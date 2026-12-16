package com.pagirvu.util;

public final class MaskingUtil {

    private MaskingUtil() {
    }

    public static String maskAccountNumber(String rawAccountNumber) {
        if (rawAccountNumber == null || rawAccountNumber.isBlank()) {
            return null;
        }
        String trimmed = rawAccountNumber.trim();
        if (trimmed.length() <= 4) {
            return "****";
        }
        int visibleCount = 4;
        return "*".repeat(trimmed.length() - visibleCount) + trimmed.substring(trimmed.length() - visibleCount);
    }
}
