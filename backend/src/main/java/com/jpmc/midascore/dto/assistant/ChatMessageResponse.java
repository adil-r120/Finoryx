package com.jpmc.midascore.dto.assistant;

import java.time.Instant;

public record ChatMessageResponse(
        Long id,
        String role,
        String content,
        String intent,
        String responseMode,
        Instant createdAt
) {
}
