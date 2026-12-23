package com.pagirvu.dto.response;

public record PublicAuthConfigResponse(
        boolean googleLoginEnabled,
        String googleClientId
) {
}
