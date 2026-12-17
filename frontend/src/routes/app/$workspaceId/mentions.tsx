import { createFileRoute } from "@tanstack/react-router";

import { MentionsPage } from "#/features/mention/components/MentionsPage.tsx";

export const Route = createFileRoute("/app/$workspaceId/mentions")({ component: MentionsPage });
