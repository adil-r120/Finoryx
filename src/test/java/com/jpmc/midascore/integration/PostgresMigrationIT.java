package com.jpmc.midascore.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * PostgreSQL Flyway migration and Hibernate schema validation test.
 * Executed only when the Maven 'postgres-it' profile is active (-Ppostgres-it).
 */
@SpringBootTest
@ActiveProfiles("postgres-test")
class PostgresMigrationIT {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void flywayMigrationsAppliedAndValidatedOnPostgres() {
        Integer appliedCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM flyway_schema_history WHERE success = true", Integer.class);
        assertTrue(appliedCount != null && appliedCount >= 4);

        Integer usersTableExists = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users'",
                Integer.class);
        assertEquals(1, usersTableExists);
    }
}
