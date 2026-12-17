# Conversation History

## Overview

`ConversationHistory` displays authenticated conversations retrieved from `GET /api/assistant/conversations` and `GET /api/assistant/conversations/{conversationId}`.

## Features

- **Date Grouping**: Groups conversations into `Today`, `Yesterday`, `Previous 7 days`, and `Older` using `Asia/Kolkata` / local calendar boundaries.
- **Search & Pagination**: Client-side title filtering (disabled when Privacy Mode is active) and `Load more` pagination (`pageSize` increment).
- **Deletion Confirmation (`DeleteConversationDialog`)**: Prompts `"Delete this conversation? This action cannot be undone."`, invalidates the TanStack Query conversation cache, resets the active chat if the deleted conversation was open, and displays confirmation feedback.
- **No Persistent Browser Storage**: Messages and conversation lists are never stored in `localStorage` or `sessionStorage`.
