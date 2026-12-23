package com.pagirvu.security;

public record VerifiedGoogleUser(
        String sub,
        String email,
        boolean emailVerified,
        String fullName,
        String pictureUrl
) {
}
