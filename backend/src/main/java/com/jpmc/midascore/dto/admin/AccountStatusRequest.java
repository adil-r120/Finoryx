package com.jpmc.midascore.dto.admin;

import jakarta.validation.constraints.NotNull;

public record AccountStatusRequest(
        @NotNull(message = "enabled flag is required.")
        Boolean enabled
) {
}
