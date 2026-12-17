package com.jpmc.midascore.dto.assistant;

import java.time.Instant;
import java.util.List;

public record ConversationResponse(
        String conversationId,
        String title,
        String lastIntent,
        Instant createdAt,
        Instant updatedAt,
        List<ChatMessageResponse> messages
) {
}
