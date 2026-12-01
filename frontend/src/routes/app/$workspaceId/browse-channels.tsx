import { createFileRoute } from "@tanstack/react-router";

import { BrowseChannelsPage } from "#/features/channel/components/BrowseChannelsPage.tsx";
import { browseChannelsSearchSchema } from "#/features/channel/schemas.ts";

export const Route = createFileRoute("/app/$workspaceId/browse-channels")({
  component: BrowseChannelsPage,
  validateSearch: browseChannelsSearchSchema,
});
