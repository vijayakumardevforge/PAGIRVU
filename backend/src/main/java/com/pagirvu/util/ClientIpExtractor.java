package com.pagirvu.util;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.util.StringUtils;

import java.util.List;

/**
 * Resolves the real client IP address across Render/Cloudflare reverse proxies
 * and normalizes loopback addresses for consistent visitor deduplication.
 */
public final class ClientIpExtractor {

    private static final List<String> SINGLE_IP_HEADERS = List.of(
            "CF-Connecting-IP",
            "True-Client-IP",
            "X-Real-IP"
    );

    private ClientIpExtractor() {
    }

    public static String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }

        for (String header : SINGLE_IP_HEADERS) {
            String candidate = normalizeCandidate(request.getHeader(header));
            if (candidate != null) {
                return candidate;
            }
        }

        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (StringUtils.hasText(forwardedFor)) {
            for (String part : forwardedFor.split(",")) {
                String candidate = normalizeCandidate(part);
                if (candidate != null) {
                    return candidate;
                }
            }
        }

        String remoteAddr = normalizeCandidate(request.getRemoteAddr());
        return remoteAddr != null ? remoteAddr : "unknown";
    }

    private static String normalizeCandidate(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        String value = raw.trim();
        if ("unknown".equalsIgnoreCase(value)) {
            return null;
        }

        // Strip bracketed IPv6 + port like "[2001:db8::1]:443"
        if (value.startsWith("[")) {
            int closingBracket = value.indexOf(']');
            if (closingBracket > 1) {
                value = value.substring(1, closingBracket);
            }
        } else if (value.contains(".") && value.indexOf(':') > 0 && value.indexOf(':') == value.lastIndexOf(':')) {
            // Strip IPv4 host:port like "203.0.113.5:54321"
            value = value.substring(0, value.indexOf(':'));
        }

        if (value.startsWith("::ffff:")) {
            value = value.substring(7);
        }

        if ("0:0:0:0:0:0:0:1".equals(value) || "::1".equals(value)) {
            return "127.0.0.1";
        }

        if (value.length() > 64) {
            value = value.substring(0, 64);
        }
        return value;
    }
}
