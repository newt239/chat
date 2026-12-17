import { z } from "zod";

import { auditActions } from "#/features/admin/utils/labels.ts";
import { workspaceRoles } from "#/features/member/utils/workspaceRoleKeys.ts";

export const adminTabValues = [
  "overview",
  "members",
  "invitations",
  "permissions",
  "apps",
  "audit",
] as const;

export const auditPeriodValues = ["day", "week", "month", "quarter", "all", "custom"] as const;

// <input type="datetime-local"> の値（ブラウザのタイムゾーンでの日時）
const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/u);

// 監査ログの絞り込みは tab=audit のときだけ使う。since / until は period=custom のときだけ見る
export const adminSearchSchema = z.object({
  action: z
    .string()
    .refine((value) => auditActions.some((entry) => entry.key === value))
    .optional()
    .catch(undefined),
  actor: z.string().optional().catch(undefined),
  period: z.enum(auditPeriodValues).optional().catch(undefined),
  // メンバー一覧の検索語とロールの絞り込みは tab=members のときだけ使う
  query: z.string().optional().catch(undefined),
  role: z
    .string()
    .refine((value) => workspaceRoles.some((entry) => entry.key === value))
    .optional()
    .catch(undefined),
  since: localDateTime.optional().catch(undefined),
  tab: z.enum(adminTabValues).default("overview").catch("overview"),
  until: localDateTime.optional().catch(undefined),
});
