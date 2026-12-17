package com.jpmc.midascore.entity;

import java.util.List;

public enum UserRole {
    ADMIN(List.of(
            "PLATFORM_ANALYTICS_VIEW",
            "CUSTOMER_360_VIEW",
            "FRAUD_MONITORING_ADMIN",
            "USER_MANAGEMENT",
            "SECURITY_AUDIT_VIEW",
            "REPORT_EXPORT",
            "AI_ASSISTANT_USE"
    )),
    CUSTOMER(List.of(
            "OWN_ACCOUNT_VIEW",
            "OWN_TRANSFERS_EXECUTE",
            "OWN_ANALYTICS_VIEW",
            "OWN_REPORTS_EXPORT",
            "AI_ASSISTANT_USE"
    )),
    ANALYST(List.of(
            "AGGREGATE_ANALYTICS_VIEW",
            "PSEUDONYMIZED_INSIGHTS_VIEW",
            "FRAUD_MONITORING_VIEW",
            "REPORT_EXPORT",
            "AI_ASSISTANT_USE"
    ));

    private final List<String> privileges;

    UserRole(List<String> privileges) {
        this.privileges = privileges;
    }

    public List<String> getPrivileges() {
        return privileges;
    }
}
