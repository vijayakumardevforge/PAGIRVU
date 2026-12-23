package com.pagirvu.security;

public interface GoogleTokenVerifier {

    VerifiedGoogleUser verifyIdToken(String idToken);

    boolean isConfigured();

    String getClientId();
}
