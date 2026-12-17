import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { formatNumber } from "@chat/i18n/format";
import { useInfiniteQuery } from "@connectrpc/connect-query";
import { IconDownload } from "@tabler/icons-react";
import { keepPreviousData } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Select } from "#/components/ui/Select/Select.tsx";
import { cn } from "#/components/ui/styles/styles.ts";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { useAdminActions } from "#/features/admin/hooks/useAdminActions.ts";
import { auditPeriodValues } from "#/features/admin/schemas.ts";
import { auditActions } from "#/features/admin/utils/labels.ts";
import { AdminService } from "#/gen/chat/v1/admin_service_pb.ts";
import { usePreferences } from "#/hooks/usePreferences.ts";

import { AuditLogTable } from "./AuditLogTable";

import type { adminSearchSchema } from "#/features/admin/schemas.ts";
import type { AdminMember } from "#/gen/chat/v1/admin_service_pb.ts";

import type { z } from "zod";

type AdminSearch = z.infer<typeof adminSearchSchema>;

// プリセットの期間（ミリ秒）
const presetDurations = {
  all: null,
  day: 86_400_000,
  month: 2_592_000_000,
  quarter: 7_776_000_000,
  week: 604_800_000,
} as const;

const adminRoute = getRouteApi("/app/$workspaceId/admin");

const pad = (value: number) => String(value).padStart(2, "0");

// <input type="datetime-local"> の形式（ブラウザのタイムゾーン、分まで）にする
const toLocalDateTime = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

const parseLocalDateTime = (value: string | undefined) =>
  value === undefined ? undefined : new Date(value);

// 終了は含まない（until 未満）。プリセットの起点は選んだときに since へ保存し、URL にないときだけ分単位に丸めた現在から求める
const auditRange = (search: AdminSearch) => {
  const period = search.period ?? "month";
  if (period === "custom") {
    return { since: parseLocalDateTime(search.since), until: parseLocalDateTime(search.until) };
  }
  const duration = presetDurations[period];
  if (duration === null) {
    return { since: undefined, until: undefined };
  }
  const since =
    parseLocalDateTime(search.since) ??
    new Date(Math.floor(Date.now() / 60_000) * 60_000 - duration);
  return { since, until: undefined };
};

type AdminAuditTabProps = {
  workspaceId: string;
  members: readonly AdminMember[];
};

export const AdminAuditTab = ({ workspaceId, members }: AdminAuditTabProps) => {
  const { t } = useTranslation();
  const { locale } = usePreferences();
  const { exportAuditLogs } = useAdminActions();
  const search = adminRoute.useSearch();
  const navigate = adminRoute.useNavigate();

  const period = search.period ?? "month";
  const { since, until } = auditRange(search);
  const isInvalidRange = since !== undefined && until !== undefined && since >= until;
  const action = auditActions.find((entry) => entry.key === search.action);

  const filter = {
    actions: action === undefined ? [] : [action.action],
    actorId: search.actor,
    since: since === undefined ? undefined : timestampFromDate(since),
    until: until === undefined ? undefined : timestampFromDate(until),
    workspaceId,
  };
  const { data, error, fetchNextPage, hasNextPage, isFetchingNextPage, isPlaceholderData } =
    // 保存先を NoSQL に移せるよう総件数やオフセットは使わず、ページトークンで続きを読み込む。絞り込みを変えても前の結果を表示したままにする
    useInfiniteQuery(
      AdminService.method.listAuditLogs,
      { ...filter, limit: 50, pageToken: "" },
      {
        getNextPageParam: (res) => res.nextPageToken || undefined,
        pageParamKey: "pageToken",
        placeholderData: keepPreviousData,
      },
    );
  const logs = data?.pages.flatMap((page) => page.logs) ?? [];

  const updateSearch = (patch: Partial<AdminSearch>) => {
    void navigate({ replace: true, search: (prev) => ({ ...prev, ...patch }) });
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-start gap-2">
          <Select
            label={t("admin.audit.actorFilter")}
            className="w-44"
            value={search.actor ?? "all"}
            onChange={(value) => {
              updateSearch({ actor: value === "all" ? undefined : value });
            }}
            options={[
              { label: t("admin.audit.allActors"), value: "all" },
              ...members.map((member) => ({ label: member.displayName, value: member.userId })),
            ]}
          />
          <Select
            label={t("admin.audit.actionFilter")}
            className="w-52"
            value={action?.key ?? "all"}
            onChange={(value) => {
              updateSearch({ action: value === "all" ? undefined : value });
            }}
            options={[
              { label: t("admin.audit.allActions"), value: "all" },
              ...auditActions.map(({ key }) => ({
                label: t(`admin.audit.actions.${key}`),
                value: key,
              })),
            ]}
          />
          <Select
            label={t("admin.audit.periodFilter")}
            className="w-36"
            value={period}
            onChange={(value) => {
              // 日時の指定に切り替えたときは、それまでの期間を初期値にする
              updateSearch(
                value === "custom"
                  ? {
                      period: value,
                      since: toLocalDateTime(since ?? new Date(Date.now() - presetDurations.month)),
                      until: undefined,
                    }
                  : {
                      period: value,
                      since:
                        presetDurations[value] === null
                          ? undefined
                          : toLocalDateTime(new Date(Date.now() - presetDurations[value])),
                      until: undefined,
                    },
              );
            }}
            options={auditPeriodValues.map((value) => ({
              label: t(`admin.audit.periods.${value}`),
              value,
            }))}
          />
          {period === "custom" && (
            <>
              <TextField
                type="datetime-local"
                label={t("admin.audit.since")}
                className="w-52"
                value={search.since ?? ""}
                onChange={(value) => {
                  updateSearch({ since: value || undefined });
                }}
              />
              <TextField
                type="datetime-local"
                label={t("admin.audit.until")}
                className="w-52"
                value={search.until ?? ""}
                errorMessage={isInvalidRange ? t("admin.audit.invalidRange") : undefined}
                onChange={(value) => {
                  updateSearch({ until: value || undefined });
                }}
              />
            </>
          )}
        </div>
        <Button
          variant="secondary"
          className="mt-5.5 ml-auto"
          isPending={exportAuditLogs.isPending}
          onPress={() => {
            exportAuditLogs.mutate(filter, {
              onSuccess: ({ content, fileName }) => {
                const url = URL.createObjectURL(
                  new Blob([content], { type: "text/csv;charset=utf-8" }),
                );
                const anchor = document.createElement("a");
                anchor.href = url;
                anchor.download = fileName;
                anchor.click();
                URL.revokeObjectURL(url);
                toast(t("admin.audit.exported"), { tone: "success" });
              },
            });
          }}
        >
          <IconDownload aria-hidden />
          {t("admin.audit.export")}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="m-0 text-caption text-danger">
          {t("admin.loadFailed")}
        </p>
      ) : (
        <div
          className={cn(
            "transition-opacity motion-reduce:transition-none",
            isPlaceholderData && "opacity-60",
          )}
        >
          <AuditLogTable logs={logs} />
        </div>
      )}
      <nav className="flex items-center justify-between gap-2 text-xs text-muted tabular-nums">
        <span>{t("admin.audit.loaded", { shown: formatNumber(logs.length, locale) })}</span>
        {hasNextPage && (
          <Button
            variant="secondary"
            size="sm"
            isPending={isFetchingNextPage}
            onPress={() => {
              void fetchNextPage();
            }}
          >
            {t("admin.audit.loadMore")}
          </Button>
        )}
      </nav>
    </div>
  );
};
