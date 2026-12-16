package com.pagirvu.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.util.regex.Pattern;

public class PhoneNumberValidator implements ConstraintValidator<ValidPhoneNumber, String> {

    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[0-9\\s-]{10,18}$");

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true; // Let @NotBlank enforce presence where required
        }
        String digits = value.replaceAll("[^0-9]", "");
        return PHONE_PATTERN.matcher(value.trim()).matches() && digits.length() >= 10 && digits.length() <= 15;
    }
}
