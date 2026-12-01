import { createFileRoute } from "@tanstack/react-router";

import { ChannelPage } from "#/features/channel/components/ChannelPage.tsx";
import { channelSearchSchema } from "#/features/channel/schemas.ts";

export const Route = createFileRoute("/app/$workspaceId/$channelId")({
  component: ChannelPage,
  validateSearch: channelSearchSchema,
});
