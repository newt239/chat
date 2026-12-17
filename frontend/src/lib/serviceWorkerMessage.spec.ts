import { describe, expect, test } from "vite-plus/test";

import { notificationClickSchema } from "#/lib/serviceWorkerMessage.ts";

describe("notificationClickSchema", () => {
  test.each(["/app/ws1/ch1", "/"])("同一オリジンのパス %s を通す", (link) => {
    expect(notificationClickSchema.safeParse({ link, type: "notification-click" }).success).toBe(
      true,
    );
  });

  test.each(["//evil.example", String.raw`/\evil.example`, "https://evil.example"])(
    "別オリジンへ飛ぶ %s を弾く",
    (link) => {
      expect(notificationClickSchema.safeParse({ link, type: "notification-click" }).success).toBe(
        false,
      );
    },
  );
});
