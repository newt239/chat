import { createFileRoute } from "@tanstack/react-router";

import { WorkspaceLayout } from "#/features/layout/components/WorkspaceLayout.tsx";
import { workspaceSearchSchema } from "#/lib/overlaySearch.ts";
import { store } from "#/providers/store/store.ts";
import { lastWorkspaceIdAtom } from "#/providers/store/workspace.ts";

export const Route = createFileRoute("/app/$workspaceId")({
  component: WorkspaceLayout,
  onEnter: ({ params }) => {
    store.set(lastWorkspaceIdAtom, params.workspaceId);
  },
  validateSearch: workspaceSearchSchema,
});
