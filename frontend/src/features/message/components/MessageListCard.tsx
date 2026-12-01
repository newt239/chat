import type { ReactNode } from "react";

import { useTranslation } from "react-i18next";

import { Link } from "#/components/ui/Link/Link.tsx";
import { useConversationLabel } from "#/features/channel/hooks/useConversationLabel.ts";
import { useDateFormat } from "#/hooks/useDateFormat.ts";
import { messageLocation } from "#/lib/messageLocation.ts";
import { toDate } from "#/lib/timestamp.ts";

import type { Message } from "#/gen/chat/v1/message_pb.ts";

type MessageListCardProps = {
  workspaceId: string;
  message: Message;
  children: ReactNode;
};

// 検索結果・スレッド一覧・メンション一覧のカード。見出しに会話の名前・日時・元の場所へのリンクを出す
export const MessageListCard = ({ workspaceId, message, children }: MessageListCardProps) => {
  const { t } = useTranslation();
  const { formatDateTime } = useDateFormat();
  const label = useConversationLabel(workspaceId)(message.channelId);
  const { parentId } = message;

  return (
    <article className="rounded-lg border border-border bg-surface font-sans text-text">
      <header className="flex items-center gap-1.5 rounded-t-lg border-b border-border bg-sunken py-1.5 pr-2 pl-3 text-xs text-muted">
        {label && <b className="max-w-1/2 truncate font-semibold text-text">{label}</b>}
        <span className="min-w-0 flex-1 truncate">
          {formatDateTime(toDate(message.createdAt))}
          {parentId !== undefined && ` · ${t("message.card.inThread")}`}
        </span>
        <Link
          {...messageLocation({
            channelId: message.channelId,
            messageId: message.id,
            parentId,
            workspaceId,
          })}
          className="shrink-0 rounded-sm px-2 py-0.5 text-xs font-semibold text-accent-text no-underline data-hovered:bg-hover"
        >
          {t(parentId === undefined ? "message.card.showInChannel" : "message.card.showInThread")}
        </Link>
      </header>
      {children}
    </article>
  );
};
