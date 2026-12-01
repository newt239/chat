import { createFileRoute, redirect } from "@tanstack/react-router";

import { SettingsPage } from "#/features/settings/components/SettingsPage.tsx";
import { findSettingsSection } from "#/features/settings/schemas.ts";

export const Route = createFileRoute("/app/$workspaceId/settings/{-$section}")({
  beforeLoad: ({ params }) => {
    if (findSettingsSection(params.section) === undefined) {
      throw redirect({
        params: { ...params, section: "account" },
        replace: true,
        to: "/app/$workspaceId/settings/{-$section}",
      });
    }
  },
  component: SettingsPage,
});
