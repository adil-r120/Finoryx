package com.jpmc.midascore.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;

class PasswordSecurityTest {

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);

    @Test
    void bcryptHashesWithUniqueSaltAndVerifiesCorrectly() {
        String raw = "SecurePassphrase2026!";
        String hash1 = encoder.encode(raw);
        String hash2 = encoder.encode(raw);

        assertNotEquals(raw, hash1);
        assertNotEquals(hash1, hash2);
        assertTrue(hash1.startsWith("$2"));
        assertTrue(encoder.matches(raw, hash1));
        assertTrue(encoder.matches(raw, hash2));
        assertFalse(encoder.matches("WrongPassword", hash1));
    }
}
