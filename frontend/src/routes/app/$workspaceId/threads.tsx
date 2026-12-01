import { createFileRoute } from "@tanstack/react-router";

import { ThreadListPage } from "#/features/thread/components/ThreadListPage.tsx";

export const Route = createFileRoute("/app/$workspaceId/threads")({ component: ThreadListPage });
