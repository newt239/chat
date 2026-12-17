import { useTranslation } from "react-i18next";

import { cn } from "#/components/ui/styles/styles.ts";
import { useAuditLogFormatter } from "#/features/admin/hooks/useAuditLogFormatter.ts";
import { auditActions, sensitiveAuditActions } from "#/features/admin/utils/labels.ts";
import { tableClassNames } from "#/features/admin/utils/tableClassNames.ts";
import { summarizeUserAgent } from "#/features/admin/utils/userAgent.ts";
import { useDateFormat } from "#/hooks/useDateFormat.ts";
import { toDate } from "#/lib/timestamp.ts";

import type { AuditLog } from "#/gen/chat/v1/admin_service_pb.ts";

const columns = ["time", "actor", "action", "target", "detail", "source"] as const;

type AuditLogTableProps = {
  logs: readonly AuditLog[];
};

export const AuditLogTable = ({ logs }: AuditLogTableProps) => {
  const { t } = useTranslation();
  const { formatDateTime } = useDateFormat();
  const { target, detail } = useAuditLogFormatter();

  if (logs.length === 0) {
    return (
      <p className="m-0 rounded-lg border border-border px-3 py-6 text-center text-caption text-muted">
        {t("admin.audit.empty")}
      </p>
    );
  }
  return (
    <div className={tableClassNames.wrapper}>
      <table className={tableClassNames.table}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className={tableClassNames.header}>
                {t(`admin.audit.columns.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => {
            const createdAt = toDate(log.createdAt);
            return (
              <tr key={log.id} className={tableClassNames.row}>
                <td className={cn(tableClassNames.cell, tableClassNames.numeric)}>
                  <time dateTime={createdAt.toISOString()}>{formatDateTime(createdAt)}</time>
                </td>
                <td className={tableClassNames.cell}>
                  {log.actor?.displayName ?? (
                    <span className="text-subtle">{t("admin.audit.unknownActor")}</span>
                  )}
                </td>
                <td className={tableClassNames.cell}>
                  <span
                    className={cn(
                      "rounded-sm border border-border bg-sunken px-1.5 py-px text-caption font-semibold text-muted",
                      sensitiveAuditActions.has(log.action) && "border-danger/40 text-danger",
                    )}
                  >
                    {t(
                      `admin.audit.actions.${auditActions.find((entry) => entry.action === log.action)?.key ?? "unspecified"}`,
                    )}
                  </span>
                </td>
                <td className={cn(tableClassNames.cell, "max-w-56 truncate")}>{target(log)}</td>
                <td className={cn(tableClassNames.cell, "text-muted")}>{detail(log)}</td>
                <td className={cn(tableClassNames.cell, tableClassNames.numeric, "text-muted")}>
                  {log.ipAddress || "—"} ·{" "}
                  {summarizeUserAgent(log.userAgent) ?? t("admin.members.unknownDevice")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
