import type { ReactNode } from "react";

import { formatRelativeTime } from "@chat/i18n/format";
import { IconEdit } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { Avatar } from "#/components/ui/Avatar/Avatar.tsx";
import { Badge } from "#/components/ui/Badge/Badge.tsx";
import { IconButton } from "#/components/ui/IconButton/IconButton.tsx";
import { usePreferences } from "#/hooks/usePreferences.ts";
import { openDialog } from "#/lib/overlaySearch.ts";
import { toDate } from "#/lib/timestamp.ts";

import type { App } from "#/gen/chat/v1/app_service_pb.ts";

type AppRowProps = {
  app: App;
  // 管理できるアプリの編集ボタンの横に置く操作
  actions: ReactNode;
};

// アプリの名前・作成者・最終使用日時を 1 行で出す
export const AppRow = ({ app, actions }: AppRowProps) => {
  const { t } = useTranslation();
  const { locale } = usePreferences();
  const navigate = useNavigate();

  return (
    <li className="flex items-center gap-2 rounded-md px-2 py-1">
      <Avatar name={app.name} src={app.avatarUrl} size={28} />
      <span className="flex min-w-0 flex-1 flex-col leading-snug">
        <span className="flex items-center gap-1.5 truncate text-body-sm">
          {app.name}
          {app.isOfficial && <Badge tone="tag">{t("app.official")}</Badge>}
        </span>
        <small className="truncate text-caption text-subtle">
          {app.isOfficial
            ? app.description
            : [
                t("app.createdBy", { name: app.createdBy?.displayName ?? "" }),
                app.lastUsedAt
                  ? t("app.lastUsed", {
                      time: formatRelativeTime(toDate(app.lastUsedAt), new Date(), locale),
                    })
                  : t("app.neverUsed"),
              ].join(" · ")}
        </small>
      </span>
      <span className="flex shrink-0 [&_button]:size-7 [&_svg]:size-4! max-md:gap-1 max-md:[&_button]:size-11">
        {app.canManage && (
          <>
            <IconButton
              label={t("app.editOf", { name: app.name })}
              onPress={() => {
                void navigate({ search: openDialog({ app: app.id, dialog: "edit-app" }), to: "." });
              }}
            >
              <IconEdit />
            </IconButton>
            {actions}
          </>
        )}
      </span>
    </li>
  );
};
