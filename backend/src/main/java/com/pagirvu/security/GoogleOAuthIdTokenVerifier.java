package com.pagirvu.security;

import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.UnauthorizedException;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigInteger;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Verifies Google Identity Services (GIS) RS256 ID tokens against Google's
 * public JWKS endpoint and Google OAuth2 access tokens against tokeninfo/userinfo.
 */
@Component
public class GoogleOAuthIdTokenVerifier implements GoogleTokenVerifier {

    private static final String OAUTH2_ACCESS_TOKEN_PREFIX = "oauth2:";
    private static final URI GOOGLE_JWKS_URI = URI.create("https://www.googleapis.com/oauth2/v3/certs");
    private static final String GOOGLE_TOKEN_INFO_URL = "https://oauth2.googleapis.com/tokeninfo?access_token=";
    private static final URI GOOGLE_USER_INFO_URI = URI.create("https://www.googleapis.com/oauth2/v3/userinfo");
    private static final Set<String> VALID_ISSUERS = Set.of(
            "https://accounts.google.com",
            "accounts.google.com"
    );
    private static final Pattern MAX_AGE_PATTERN = Pattern.compile("max-age=(\\d+)");
    private static final long DEFAULT_CACHE_TTL_SECONDS = 3600L;
    private static final long MIN_REFRESH_INTERVAL_SECONDS = 15L;

    private final String clientId;
    private final ObjectMapper objectMapper;
    private final Supplier<JwksFetchResult> jwksFetcher;
    private final Function<String, AccessTokenProfileFetchResult> accessTokenFetcher;
    private final Object jwksLock = new Object();
    private volatile CachedJwks cachedJwks = new CachedJwks(Map.of(), Instant.EPOCH, Instant.EPOCH);

    @Autowired
    public GoogleOAuthIdTokenVerifier(
            @Value("${app.google.client-id:}") String clientId,
            ObjectMapper objectMapper
    ) {
        this(clientId, objectMapper, defaultHttpFetcher(), defaultAccessTokenFetcher());
    }

    GoogleOAuthIdTokenVerifier(
            String clientId,
            ObjectMapper objectMapper,
            Supplier<JwksFetchResult> jwksFetcher
    ) {
        this(clientId, objectMapper, jwksFetcher, defaultAccessTokenFetcher());
    }

    GoogleOAuthIdTokenVerifier(
            String clientId,
            ObjectMapper objectMapper,
            Supplier<JwksFetchResult> jwksFetcher,
            Function<String, AccessTokenProfileFetchResult> accessTokenFetcher
    ) {
        this.clientId = clientId == null ? "" : clientId.trim();
        this.objectMapper = objectMapper;
        this.jwksFetcher = jwksFetcher;
        this.accessTokenFetcher = accessTokenFetcher;
    }

    private static Supplier<JwksFetchResult> defaultHttpFetcher() {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        return () -> {
            try {
                HttpRequest request = HttpRequest.newBuilder(GOOGLE_JWKS_URI)
                        .timeout(Duration.ofSeconds(5))
                        .GET()
                        .build();
                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                if (response.statusCode() < 200 || response.statusCode() >= 300) {
                    throw new UnauthorizedException("Unable to reach Google key verification service.");
                }
                long ttlSeconds = parseCacheMaxAge(response.headers().firstValue("Cache-Control").orElse(null));
                return new JwksFetchResult(response.body(), ttlSeconds);
            } catch (UnauthorizedException ex) {
                throw ex;
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw new UnauthorizedException("Google verification request was interrupted.");
            } catch (Exception ex) {
                throw new UnauthorizedException("Unable to verify Google sign-in token right now.");
            }
        };
    }

    private static Function<String, AccessTokenProfileFetchResult> defaultAccessTokenFetcher() {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        return (accessToken) -> {
            try {
                URI tokenInfoUri = URI.create(
                        GOOGLE_TOKEN_INFO_URL + URLEncoder.encode(accessToken, StandardCharsets.UTF_8)
                );
                HttpRequest tokenInfoReq = HttpRequest.newBuilder(tokenInfoUri)
                        .timeout(Duration.ofSeconds(5))
                        .GET()
                        .build();
                HttpResponse<String> tokenInfoRes = httpClient.send(
                        tokenInfoReq,
                        HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8)
                );
                if (tokenInfoRes.statusCode() < 200 || tokenInfoRes.statusCode() >= 300) {
                    throw new UnauthorizedException("Invalid or expired Google sign-in token. Please try again.");
                }

                HttpRequest userInfoReq = HttpRequest.newBuilder(GOOGLE_USER_INFO_URI)
                        .timeout(Duration.ofSeconds(5))
                        .header("Authorization", "Bearer " + accessToken)
                        .GET()
                        .build();
                HttpResponse<String> userInfoRes = httpClient.send(
                        userInfoReq,
                        HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8)
                );
                String userInfoBody = (userInfoRes.statusCode() >= 200 && userInfoRes.statusCode() < 300)
                        ? userInfoRes.body()
                        : null;
                return new AccessTokenProfileFetchResult(tokenInfoRes.body(), userInfoBody);
            } catch (UnauthorizedException ex) {
                throw ex;
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw new UnauthorizedException("Google verification request was interrupted.");
            } catch (Exception ex) {
                throw new UnauthorizedException("Unable to verify Google sign-in right now.");
            }
        };
    }

    @Override
    public boolean isConfigured() {
        return StringUtils.hasText(clientId);
    }

    @Override
    public String getClientId() {
        return isConfigured() ? clientId : null;
    }

    @Override
    public VerifiedGoogleUser verifyIdToken(String idToken) {
        if (!isConfigured()) {
            throw new BadRequestException("Google Sign-In is not configured on this server yet. Please set GOOGLE_CLIENT_ID.");
        }
        if (!StringUtils.hasText(idToken)) {
            throw new BadRequestException("Google ID token is required.");
        }

        String trimmedToken = idToken.trim();
        if (trimmedToken.startsWith(OAUTH2_ACCESS_TOKEN_PREFIX)) {
            return verifyOAuth2AccessToken(trimmedToken.substring(OAUTH2_ACCESS_TOKEN_PREFIX.length()).trim());
        }

        TokenHeader header = extractAndValidateHeader(trimmedToken);
        PublicKey publicKey = resolveSigningKey(header.kid());

        Claims claims;
        try {
            claims = Jwts.parser()
                    .verifyWith(publicKey)
                    .clockSkewSeconds(60)
                    .build()
                    .parseSignedClaims(trimmedToken)
                    .getPayload();
        } catch (ExpiredJwtException ex) {
            throw new UnauthorizedException("Google sign-in token expired. Please click 'Sign in with Google' again.");
        } catch (JwtException | IllegalArgumentException ex) {
            throw new UnauthorizedException("Invalid Google ID token signature or format.");
        }

        String issuer = claims.getIssuer();
        if (!StringUtils.hasText(issuer) || !VALID_ISSUERS.contains(issuer)) {
            throw new UnauthorizedException("Untrusted Google token issuer.");
        }

        Set<String> audiences = claims.getAudience();
        if (audiences == null || !audiences.contains(clientId)) {
            throw new UnauthorizedException("Google ID token does not match this application's Google Client ID.");
        }
        if (audiences.size() > 1) {
            String azp = claims.get("azp", String.class);
            if (!clientId.equals(azp)) {
                throw new UnauthorizedException("Google ID token authorized party does not match this application.");
            }
        }

        String sub = claims.getSubject();
        if (!StringUtils.hasText(sub)) {
            throw new UnauthorizedException("Google ID token is missing account identifier.");
        }

        String email = claims.get("email", String.class);
        if (!StringUtils.hasText(email)) {
            throw new UnauthorizedException("Google account email address is unavailable.");
        }
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        Object emailVerifiedClaim = claims.get("email_verified");
        boolean emailVerified = emailVerifiedClaim instanceof Boolean b
                ? b
                : emailVerifiedClaim != null && "true".equalsIgnoreCase(String.valueOf(emailVerifiedClaim));
        if (!emailVerified) {
            throw new UnauthorizedException("Please verify your email address with Google before signing in.");
        }

        String fullName = claims.get("name", String.class);
        if (!StringUtils.hasText(fullName)) {
            int atIdx = normalizedEmail.indexOf('@');
            fullName = atIdx > 0 ? normalizedEmail.substring(0, atIdx) : "Pagirvu User";
        } else {
            fullName = fullName.trim();
        }

        String picture = claims.get("picture", String.class);
        String pictureUrl = StringUtils.hasText(picture) ? picture.trim() : null;

        return new VerifiedGoogleUser(sub.trim(), normalizedEmail, true, fullName, pictureUrl);
    }

    private VerifiedGoogleUser verifyOAuth2AccessToken(String accessToken) {
        if (!StringUtils.hasText(accessToken)) {
            throw new UnauthorizedException("Google access token is missing.");
        }

        AccessTokenProfileFetchResult fetched = accessTokenFetcher.apply(accessToken);
        try {
            JsonNode tokenInfo = objectMapper.readTree(fetched.tokenInfoBody());

            String aud = tokenInfo.hasNonNull("aud") ? tokenInfo.get("aud").asString("").trim() : "";
            String azp = tokenInfo.hasNonNull("azp") ? tokenInfo.get("azp").asString("").trim() : "";
            if (!clientId.equals(aud) && !clientId.equals(azp)) {
                throw new UnauthorizedException("Google access token does not match this application's Google Client ID.");
            }

            if (tokenInfo.hasNonNull("expires_in")) {
                long expiresIn = Long.parseLong(tokenInfo.get("expires_in").asString("0"));
                if (expiresIn <= 0) {
                    throw new UnauthorizedException("Google sign-in session expired. Please try again.");
                }
            }

            String sub = tokenInfo.hasNonNull("sub") ? tokenInfo.get("sub").asString("").trim() : "";
            String email = tokenInfo.hasNonNull("email") ? tokenInfo.get("email").asString("").trim() : "";
            String emailVerifiedRaw = tokenInfo.hasNonNull("email_verified")
                    ? tokenInfo.get("email_verified").asString("")
                    : "";
            boolean emailVerified = "true".equalsIgnoreCase(emailVerifiedRaw)
                    || (tokenInfo.hasNonNull("email_verified") && tokenInfo.get("email_verified").asBoolean(false));

            String fullName = null;
            String pictureUrl = null;
            if (StringUtils.hasText(fetched.userInfoBody())) {
                JsonNode userInfo = objectMapper.readTree(fetched.userInfoBody());
                String userInfoSub = userInfo.hasNonNull("sub") ? userInfo.get("sub").asString("").trim() : "";
                if (StringUtils.hasText(sub) && StringUtils.hasText(userInfoSub) && !sub.equals(userInfoSub)) {
                    throw new UnauthorizedException("Google user identity mismatch.");
                }
                if (!StringUtils.hasText(sub)) {
                    sub = userInfoSub;
                }
                if (!StringUtils.hasText(email) && userInfo.hasNonNull("email")) {
                    email = userInfo.get("email").asString("").trim();
                }
                if (!emailVerified && userInfo.hasNonNull("email_verified")) {
                    emailVerified = "true".equalsIgnoreCase(userInfo.get("email_verified").asString(""))
                            || userInfo.get("email_verified").asBoolean(false);
                }
                if (userInfo.hasNonNull("name")) {
                    fullName = userInfo.get("name").asString("").trim();
                }
                if (userInfo.hasNonNull("picture")) {
                    pictureUrl = userInfo.get("picture").asString("").trim();
                }
            }

            if (!StringUtils.hasText(sub)) {
                throw new UnauthorizedException("Google account identifier is missing.");
            }
            if (!StringUtils.hasText(email)) {
                throw new UnauthorizedException("Google account email address is unavailable.");
            }
            if (!emailVerified) {
                throw new UnauthorizedException("Please verify your email address with Google before signing in.");
            }

            String normalizedEmail = email.toLowerCase(Locale.ROOT);
            if (!StringUtils.hasText(fullName)) {
                int atIdx = normalizedEmail.indexOf('@');
                fullName = atIdx > 0 ? normalizedEmail.substring(0, atIdx) : "Pagirvu User";
            }

            return new VerifiedGoogleUser(
                    sub,
                    normalizedEmail,
                    true,
                    fullName,
                    StringUtils.hasText(pictureUrl) ? pictureUrl : null
            );
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new UnauthorizedException("Unable to parse Google verification response.");
        }
    }

    private TokenHeader extractAndValidateHeader(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new UnauthorizedException("Malformed Google ID token.");
        }
        try {
            byte[] headerBytes = Base64.getUrlDecoder().decode(parts[0]);
            JsonNode headerNode = objectMapper.readTree(headerBytes);
            String alg = headerNode.hasNonNull("alg") ? headerNode.get("alg").asString("") : "";
            String kid = headerNode.hasNonNull("kid") ? headerNode.get("kid").asString("") : "";
            if (!"RS256".equalsIgnoreCase(alg) || !StringUtils.hasText(kid)) {
                throw new UnauthorizedException("Unsupported Google ID token algorithm or key header.");
            }
            return new TokenHeader(alg, kid.trim());
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new UnauthorizedException("Malformed Google ID token header.");
        }
    }

    private PublicKey resolveSigningKey(String kid) {
        Instant now = Instant.now();
        CachedJwks current = cachedJwks;
        PublicKey key = current.keys().get(kid);
        if (key != null && now.isBefore(current.expiresAt())) {
            return key;
        }

        synchronized (jwksLock) {
            now = Instant.now();
            current = cachedJwks;
            key = current.keys().get(kid);
            if (key != null && now.isBefore(current.expiresAt())) {
                return key;
            }
            boolean forceKeyRotationRefresh = key == null
                    && Duration.between(current.fetchedAt(), now).getSeconds() >= MIN_REFRESH_INTERVAL_SECONDS;
            boolean expired = !now.isBefore(current.expiresAt());
            if (!expired && !forceKeyRotationRefresh) {
                throw new UnauthorizedException("Unrecognized Google signing key ID.");
            }

            JwksFetchResult fetched = jwksFetcher.get();
            Map<String, PublicKey> parsedKeys = parseJwksKeys(fetched.body());
            long ttl = Math.max(60L, fetched.cacheSeconds());
            cachedJwks = new CachedJwks(parsedKeys, now.plusSeconds(ttl), now);
            PublicKey refreshedKey = parsedKeys.get(kid);
            if (refreshedKey == null) {
                throw new UnauthorizedException("Unrecognized Google signing key ID.");
            }
            return refreshedKey;
        }
    }

    private Map<String, PublicKey> parseJwksKeys(String jsonBody) {
        try {
            JsonNode root = objectMapper.readTree(jsonBody);
            JsonNode keysArray = root.get("keys");
            if (keysArray == null || !keysArray.isArray()) {
                throw new UnauthorizedException("Invalid Google JWKS response.");
            }
            KeyFactory rsaFactory = KeyFactory.getInstance("RSA");
            Map<String, PublicKey> result = new HashMap<>();
            for (JsonNode jwk : keysArray) {
                String kty = jwk.hasNonNull("kty") ? jwk.get("kty").asString("") : "";
                String kid = jwk.hasNonNull("kid") ? jwk.get("kid").asString("") : "";
                String n = jwk.hasNonNull("n") ? jwk.get("n").asString("") : "";
                String e = jwk.hasNonNull("e") ? jwk.get("e").asString("") : "";
                if ("RSA".equalsIgnoreCase(kty) && StringUtils.hasText(kid)
                        && StringUtils.hasText(n) && StringUtils.hasText(e)) {
                    BigInteger modulus = new BigInteger(1, Base64.getUrlDecoder().decode(n));
                    BigInteger exponent = new BigInteger(1, Base64.getUrlDecoder().decode(e));
                    PublicKey publicKey = rsaFactory.generatePublic(new RSAPublicKeySpec(modulus, exponent));
                    result.put(kid, publicKey);
                }
            }
            if (result.isEmpty()) {
                throw new UnauthorizedException("No usable RSA signing keys returned by Google.");
            }
            return Collections.unmodifiableMap(result);
        } catch (UnauthorizedException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new UnauthorizedException("Failed to parse Google public signing keys.");
        }
    }

    private static long parseCacheMaxAge(String cacheControl) {
        if (!StringUtils.hasText(cacheControl)) {
            return DEFAULT_CACHE_TTL_SECONDS;
        }
        Matcher matcher = MAX_AGE_PATTERN.matcher(cacheControl);
        if (matcher.find()) {
            try {
                return Long.parseLong(matcher.group(1));
            } catch (NumberFormatException ignored) {
                return DEFAULT_CACHE_TTL_SECONDS;
            }
        }
        return DEFAULT_CACHE_TTL_SECONDS;
    }

    record JwksFetchResult(String body, long cacheSeconds) {
    }

    record AccessTokenProfileFetchResult(String tokenInfoBody, String userInfoBody) {
    }

    private record CachedJwks(Map<String, PublicKey> keys, Instant expiresAt, Instant fetchedAt) {
    }

    private record TokenHeader(String alg, String kid) {
    }
}
