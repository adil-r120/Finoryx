package com.jpmc.midascore.dto.assistant;

import java.util.List;

public record SuggestedQuestionResponse(
        String role,
        List<String> suggestions
) {
}
