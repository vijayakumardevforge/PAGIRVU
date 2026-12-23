package com.pagirvu.dto.response;

public record GooglePrefillResponse(
        String email,
        String fullName,
        String pictureUrl
) {
}
