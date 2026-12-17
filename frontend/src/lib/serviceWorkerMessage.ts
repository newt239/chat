import { z } from "zod";

// 通知を押したとき SW がタブへ渡す遷移先。`//host` や `/\host` は別オリジンになるため弾く
export const notificationClickSchema = z.object({
  link: z.string().regex(/^\/(?![/\\])/),
  type: z.literal("notification-click"),
});

export type NotificationClick = z.infer<typeof notificationClickSchema>;
