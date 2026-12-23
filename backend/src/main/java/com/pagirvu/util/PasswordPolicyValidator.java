package com.pagirvu.util;

import com.pagirvu.exception.BadRequestException;

public final class PasswordPolicyValidator {

    private PasswordPolicyValidator() {
    }

    public static void validateStrongPassword(String rawPassword, String fieldLabel) {
        String label = (fieldLabel == null || fieldLabel.isBlank()) ? "Password" : fieldLabel.trim();
        if (rawPassword == null || rawPassword.isBlank()) {
            throw new BadRequestException(label + " cannot be blank or spaces only.");
        }
        if (rawPassword.length() < 8 || rawPassword.length() > 128) {
            throw new BadRequestException(label + " must be between 8 and 128 characters.");
        }
        boolean hasUppercase = false;
        boolean hasSpecial = false;
        for (int i = 0; i < rawPassword.length(); i++) {
            char ch = rawPassword.charAt(i);
            if (Character.isUpperCase(ch)) {
                hasUppercase = true;
            } else if (!Character.isLetterOrDigit(ch) && !Character.isWhitespace(ch)) {
                hasSpecial = true;
            }
        }
        if (!hasUppercase || !hasSpecial) {
            throw new BadRequestException(
                    label + " must include at least one uppercase letter (A-Z) and one special character (e.g. @, #, $, !)."
            );
        }
    }
}
