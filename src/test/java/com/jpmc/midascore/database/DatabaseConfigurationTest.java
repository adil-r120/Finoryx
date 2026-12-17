package com.jpmc.midascore.database;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.output.MigrateResult;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.util.HashSet;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class DatabaseConfigurationTest {

    @Autowired
    private DataSource dataSource;

    @Test
    void h2TestProfileStartsAndCreatesExpectedTables() throws Exception {
        Set<String> tables = new HashSet<>();
        try (Connection conn = dataSource.getConnection();
             ResultSet rs = conn.getMetaData().getTables(null, "PUBLIC", "%", new String[]{"TABLE"})) {
            while (rs.next()) {
                tables.add(rs.getString("TABLE_NAME").toUpperCase());
            }
        }
        assertTrue(tables.contains("USERS"));
        assertTrue(tables.contains("TRANSACTIONS"));
        assertTrue(tables.contains("TRANSACTION_AUDITS"));
    }

    @Test
    void flywayMigrationsExecuteCleanlyOnPostgreSqlCompatibleH2() {
        Flyway flyway = Flyway.configure()
                .dataSource("jdbc:h2:mem:flywaycheckdb;MODE=PostgreSQL;DB_CLOSE_DELAY=-1", "sa", "")
                .locations("classpath:db/migration")
                .load();

        MigrateResult result = flyway.migrate();
        assertTrue(result.success);
        assertEquals(4, result.migrationsExecuted);
    }
}
