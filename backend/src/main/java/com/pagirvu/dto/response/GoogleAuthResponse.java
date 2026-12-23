package com.pagirvu.dto.response;

public record GoogleAuthResponse(
        boolean authenticated,
        AuthResponse auth,
        GooglePrefillResponse googlePrefill,
        String notice
) {
    public static GoogleAuthResponse loggedIn(AuthResponse auth) {
        return new GoogleAuthResponse(true, auth, null, auth.registrationNotice());
    }

    public static GoogleAuthResponse registrationRequired(String email, String fullName, String pictureUrl) {
        return new GoogleAuthResponse(
                false,
                null,
                new GooglePrefillResponse(email, fullName, pictureUrl),
                "Google account verified. Complete your Donor / Provider or Trust / NGO registration to continue."
        );
    }
}
