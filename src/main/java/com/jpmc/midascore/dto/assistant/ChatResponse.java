package com.jpmc.midascore.dto.assistant;

import java.time.Instant;
import java.util.List;

public record ChatResponse(
        String conversationId,
        String intent,
        String answer,
        String responseMode,
        boolean dataAvailable,
        List<String> suggestedQuestions,
        Instant timestamp
) {
}
