package com.pagirvu.unit;

import com.pagirvu.exception.BadRequestException;
import com.pagirvu.util.PasswordPolicyValidator;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PasswordPolicyValidatorTest {

    @Test
    void acceptsPasswordsWithUppercaseSpecialCharAndMinimumLength() {
        assertThatCode(() -> PasswordPolicyValidator.validateStrongPassword("StrongPass@123", "Password"))
                .doesNotThrowAnyException();
        assertThatCode(() -> PasswordPolicyValidator.validateStrongPassword("Pagirvu#9", "Password"))
                .doesNotThrowAnyException();
    }

    @Test
    void rejectsPasswordsMissingLengthUppercaseOrSpecialCharacter() {
        assertThatThrownBy(() -> PasswordPolicyValidator.validateStrongPassword("weakpass@1", "Password"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("uppercase");

        assertThatThrownBy(() -> PasswordPolicyValidator.validateStrongPassword("WeakPass123", "Password"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("special character");

        assertThatThrownBy(() -> PasswordPolicyValidator.validateStrongPassword("Short@1", "Password"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("8 and 128");

        assertThatThrownBy(() -> PasswordPolicyValidator.validateStrongPassword("   ", "Password"))
                .isInstanceOf(BadRequestException.class);
    }
}
