# Finoryx AI Interface (`/assistant`)

## Overview

The **Finoryx AI** full-page workspace (`/assistant`) provides an authenticated, read-only conversational financial intelligence interface for `CUSTOMER`, `ANALYST`, and `ADMIN` roles.

## Layout & Responsiveness

- **Desktop (`lg+`)**: Collapsible `256px` conversation history sidebar (`ConversationHistory`) alongside a centered reading workspace (`max-w-[820px]`), sticky `ChatComposer`, and header status indicator.
- **Tablet & Mobile**: Full-width conversation view with a slide-over history drawer, compact header, and safe-area-aware composer.
- **Shared State (`AssistantContext`)**: Expanding from the floating panel to `/assistant` preserves the active `conversationId`, message list, and unsent draft without duplicating requests.

## Welcome Screen & Role-Specific Suggestions

When no conversation is selected, `AssistantWelcome` displays the Finoryx AI emblem, the headline `"How can I help with your finances?"`, and role-scoped suggestions fetched from `GET /api/assistant/suggestions` (never exposing administrative prompts to customers).
