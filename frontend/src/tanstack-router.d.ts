import type { router } from "#/lib/router.ts";

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
