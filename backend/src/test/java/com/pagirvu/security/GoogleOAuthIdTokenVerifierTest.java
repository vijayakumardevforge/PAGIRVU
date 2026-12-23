package com.pagirvu.security;

import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.UnauthorizedException;
import io.jsonwebtoken.Jwts;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.math.BigInteger;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GoogleOAuthIdTokenVerifierTest {

    private static final String CLIENT_ID = "123456789-testclient.apps.googleusercontent.com";
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void verifiesValidRs256GoogleIdTokenAndCachesJwks() throws Exception {
        KeyPair keyPair = generateRsaKeyPair();
        String jwksJson = buildJwksJson("kid-1", (RSAPublicKey) keyPair.getPublic());
        AtomicInteger fetchCount = new AtomicInteger();

        GoogleOAuthIdTokenVerifier verifier = new GoogleOAuthIdTokenVerifier(
                CLIENT_ID,
                objectMapper,
                () -> {
                    fetchCount.incrementAndGet();
                    return new GoogleOAuthIdTokenVerifier.JwksFetchResult(jwksJson, 3600);
                }
        );

        String token = Jwts.builder()
                .header().add("kid", "kid-1").and()
                .issuer("https://accounts.google.com")
                .audience().add(CLIENT_ID).and()
                .subject("google-sub-999")
                .claim("email", "Priya.Sharma@Gmail.com")
                .claim("email_verified", true)
                .claim("name", "Priya Sharma")
                .claim("picture", "https://lh3.googleusercontent.com/avatar.png")
                .issuedAt(Date.from(Instant.now().minusSeconds(10)))
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(keyPair.getPrivate(), Jwts.SIG.RS256)
                .compact();

        VerifiedGoogleUser verified = verifier.verifyIdToken(token);
        assertThat(verified.sub()).isEqualTo("google-sub-999");
        assertThat(verified.email()).isEqualTo("priya.sharma@gmail.com");
        assertThat(verified.emailVerified()).isTrue();
        assertThat(verified.fullName()).isEqualTo("Priya Sharma");
        assertThat(verified.pictureUrl()).isEqualTo("https://lh3.googleusercontent.com/avatar.png");

        // Second call hits cached JWKS without re-fetching
        verifier.verifyIdToken(token);
        assertThat(fetchCount.get()).isEqualTo(1);
    }

    @Test
    void rejectsWrongAudienceUnverifiedEmailExpiredAndUntrustedSignature() throws Exception {
        KeyPair trustedKeyPair = generateRsaKeyPair();
        KeyPair untrustedKeyPair = generateRsaKeyPair();
        String jwksJson = buildJwksJson("kid-trusted", (RSAPublicKey) trustedKeyPair.getPublic());

        GoogleOAuthIdTokenVerifier verifier = new GoogleOAuthIdTokenVerifier(
                CLIENT_ID,
                objectMapper,
                () -> new GoogleOAuthIdTokenVerifier.JwksFetchResult(jwksJson, 3600)
        );

        String wrongAudience = Jwts.builder()
                .header().add("kid", "kid-trusted").and()
                .issuer("https://accounts.google.com")
                .audience().add("other-app.apps.googleusercontent.com").and()
                .subject("sub-1")
                .claim("email", "user@gmail.com")
                .claim("email_verified", true)
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(trustedKeyPair.getPrivate(), Jwts.SIG.RS256)
                .compact();
        assertThatThrownBy(() -> verifier.verifyIdToken(wrongAudience))
                .isInstanceOf(UnauthorizedException.class);

        String unverifiedEmail = Jwts.builder()
                .header().add("kid", "kid-trusted").and()
                .issuer("https://accounts.google.com")
                .audience().add(CLIENT_ID).and()
                .subject("sub-2")
                .claim("email", "user@gmail.com")
                .claim("email_verified", false)
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(trustedKeyPair.getPrivate(), Jwts.SIG.RS256)
                .compact();
        assertThatThrownBy(() -> verifier.verifyIdToken(unverifiedEmail))
                .isInstanceOf(UnauthorizedException.class);

        String expiredToken = Jwts.builder()
                .header().add("kid", "kid-trusted").and()
                .issuer("https://accounts.google.com")
                .audience().add(CLIENT_ID).and()
                .subject("sub-3")
                .claim("email", "user@gmail.com")
                .claim("email_verified", true)
                .expiration(Date.from(Instant.now().minusSeconds(300)))
                .signWith(trustedKeyPair.getPrivate(), Jwts.SIG.RS256)
                .compact();
        assertThatThrownBy(() -> verifier.verifyIdToken(expiredToken))
                .isInstanceOf(UnauthorizedException.class);

        String badSignature = Jwts.builder()
                .header().add("kid", "kid-trusted").and()
                .issuer("https://accounts.google.com")
                .audience().add(CLIENT_ID).and()
                .subject("sub-4")
                .claim("email", "user@gmail.com")
                .claim("email_verified", true)
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(untrustedKeyPair.getPrivate(), Jwts.SIG.RS256)
                .compact();
        assertThatThrownBy(() -> verifier.verifyIdToken(badSignature))
                .isInstanceOf(UnauthorizedException.class);

        GoogleOAuthIdTokenVerifier unconfigured = new GoogleOAuthIdTokenVerifier(
                "",
                objectMapper,
                () -> new GoogleOAuthIdTokenVerifier.JwksFetchResult(jwksJson, 3600)
        );
        assertThat(unconfigured.isConfigured()).isFalse();
        assertThatThrownBy(() -> unconfigured.verifyIdToken(wrongAudience))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void verifiesOAuth2AccessTokenWithMatchingAudienceAndRejectsUntrustedOrUnverified() {
        GoogleOAuthIdTokenVerifier verifier = new GoogleOAuthIdTokenVerifier(
                CLIENT_ID,
                objectMapper,
                () -> new GoogleOAuthIdTokenVerifier.JwksFetchResult("{\"keys\":[]}", 3600),
                (token) -> switch (token) {
                    case "valid-token" -> new GoogleOAuthIdTokenVerifier.AccessTokenProfileFetchResult(
                            "{\"aud\":\"" + CLIENT_ID + "\",\"sub\":\"oauth-sub-1\",\"email\":\"Anitha.Raj@Gmail.com\",\"email_verified\":\"true\",\"expires_in\":\"3599\"}",
                            "{\"sub\":\"oauth-sub-1\",\"name\":\"Anitha Raj\",\"picture\":\"https://example.com/pic.png\"}"
                    );
                    case "wrong-aud-token" -> new GoogleOAuthIdTokenVerifier.AccessTokenProfileFetchResult(
                            "{\"aud\":\"evil-app.apps.googleusercontent.com\",\"sub\":\"oauth-sub-2\",\"email\":\"victim@gmail.com\",\"email_verified\":\"true\",\"expires_in\":\"3599\"}",
                            "{\"sub\":\"oauth-sub-2\",\"name\":\"Victim\"}"
                    );
                    case "unverified-token" -> new GoogleOAuthIdTokenVerifier.AccessTokenProfileFetchResult(
                            "{\"aud\":\"" + CLIENT_ID + "\",\"sub\":\"oauth-sub-3\",\"email\":\"raw@gmail.com\",\"email_verified\":\"false\",\"expires_in\":\"3599\"}",
                            "{\"sub\":\"oauth-sub-3\",\"name\":\"Raw User\"}"
                    );
                    default -> throw new UnauthorizedException("Invalid token");
                }
        );

        VerifiedGoogleUser verified = verifier.verifyIdToken("oauth2:valid-token");
        assertThat(verified.sub()).isEqualTo("oauth-sub-1");
        assertThat(verified.email()).isEqualTo("anitha.raj@gmail.com");
        assertThat(verified.fullName()).isEqualTo("Anitha Raj");
        assertThat(verified.emailVerified()).isTrue();

        assertThatThrownBy(() -> verifier.verifyIdToken("oauth2:wrong-aud-token"))
                .isInstanceOf(UnauthorizedException.class);
        assertThatThrownBy(() -> verifier.verifyIdToken("oauth2:unverified-token"))
                .isInstanceOf(UnauthorizedException.class);
        assertThatThrownBy(() -> verifier.verifyIdToken("malformed-token"))
                .isInstanceOf(UnauthorizedException.class);
    }

    private KeyPair generateRsaKeyPair() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        return generator.generateKeyPair();
    }

    private String buildJwksJson(String kid, RSAPublicKey publicKey) {
        Map<String, Object> jwk = Map.of(
                "kty", "RSA",
                "alg", "RS256",
                "use", "sig",
                "kid", kid,
                "n", encodeUnsignedBigInt(publicKey.getModulus()),
                "e", encodeUnsignedBigInt(publicKey.getPublicExponent())
        );
        return objectMapper.writeValueAsString(Map.of("keys", List.of(jwk)));
    }

    private String encodeUnsignedBigInt(BigInteger value) {
        byte[] bytes = value.toByteArray();
        if (bytes.length > 1 && bytes[0] == 0) {
            byte[] stripped = new byte[bytes.length - 1];
            System.arraycopy(bytes, 1, stripped, 0, stripped.length);
            bytes = stripped;
        }
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
