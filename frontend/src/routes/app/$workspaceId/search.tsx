import { createFileRoute } from "@tanstack/react-router";

import { SearchPage } from "#/features/search/components/SearchPage.tsx";
import { searchQuerySchema } from "#/features/search/schemas.ts";

export const Route = createFileRoute("/app/$workspaceId/search")({
  component: SearchPage,
  validateSearch: searchQuerySchema,
});
