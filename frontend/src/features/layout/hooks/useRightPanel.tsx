import { skipToken, useQuery } from "@connectrpc/connect-query";
import { IconExternalLink } from "@tabler/icons-react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";

import { LinkButton } from "#/components/ui/LinkButton/LinkButton.tsx";
import { Tooltip } from "#/components/ui/Tooltip/Tooltip.tsx";
import { ChannelInfoPanel } from "#/features/channel/components/ChannelInfoPanel.tsx";
import { ChannelMemberPanel } from "#/features/channel/components/ChannelMemberPanel.tsx";
import { UserProfilePanel } from "#/features/member/components/UserProfilePanel.tsx";
import { PinnedPanel } from "#/features/pin/components/PinnedPanel.tsx";
import { ProfileEditor } from "#/features/settings/components/ProfileEditor.tsx";
import { ThreadFollowButton } from "#/features/thread/components/ThreadFollowButton.tsx";
import { ThreadPanel } from "#/features/thread/components/ThreadPanel.tsx";
import { UserGroupPanel } from "#/features/userGroup/components/UserGroupPanel.tsx";
import { ThreadService } from "#/gen/chat/v1/thread_service_pb.ts";
import { closePanel, workspaceRoute } from "#/lib/overlaySearch.ts";
import { isTauri } from "#/lib/platform/platform.ts";
import { myUserIdAtom } from "#/providers/store/store.ts";

/** 右パネル（モバイルでは全画面のページ）に出す内容と閉じる操作。 ?profile= などの search がスレッドのパスより優先する */
export const useRightPanel = (workspaceId: string) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { channelId, messageId } = useParams({ strict: false });
  const { group, panel, profile } = workspaceRoute.useSearch();
  const myId = useAtomValue(myUserIdAtom);
  const channelPanel = channelId === undefined ? undefined : panel;
  const isThreadOpen = messageId !== undefined && channelId !== undefined;
  const { data: isFollowingThread } = useQuery(
    ThreadService.method.getThreadMetadata,
    isThreadOpen ? { messageId } : skipToken,
    { select: (res) => res.metadata?.isFollowing ?? false },
  );

  const close = () => {
    if (
      profile === undefined &&
      group === undefined &&
      channelPanel === undefined &&
      isThreadOpen
    ) {
      void navigate({ params: { channelId, workspaceId }, to: "/app/$workspaceId/$channelId" });
      return;
    }
    void navigate({ search: closePanel, to: "." });
  };

  const content = (() => {
    if (profile !== undefined) {
      // 自分のプロフィールはこのパネルで編集する
      return profile === myId
        ? {
            body: <ProfileEditor />,
            extra: null,
            key: "profile-me",
            title: t("shell.rightPanel.myProfile"),
          }
        : {
            body: <UserProfilePanel workspaceId={workspaceId} userId={profile} />,
            extra: null,
            key: `profile-${profile}`,
            title: t("shell.rightPanel.profile"),
          };
    }
    if (group !== undefined) {
      return {
        body: <UserGroupPanel workspaceId={workspaceId} groupId={group} />,
        extra: null,
        key: `group-${group}`,
        title: t("shell.rightPanel.userGroup"),
      };
    }
    if (channelId !== undefined && channelPanel !== undefined) {
      return {
        info: {
          body: <ChannelInfoPanel workspaceId={workspaceId} channelId={channelId} />,
          extra: null,
          key: `info-${channelId}`,
          title: t("shell.rightPanel.channelInfo"),
        },
        members: {
          body: <ChannelMemberPanel workspaceId={workspaceId} channelId={channelId} />,
          extra: null,
          key: `members-${channelId}`,
          title: t("shell.rightPanel.members"),
        },
        pins: {
          body: <PinnedPanel workspaceId={workspaceId} channelId={channelId} />,
          extra: null,
          key: `pins-${channelId}`,
          title: t("shell.rightPanel.pins"),
        },
      }[channelPanel];
    }
    if (isThreadOpen) {
      return {
        body: <ThreadPanel channelId={channelId} threadId={messageId} />,
        extra: (
          <>
            {isFollowingThread !== undefined && (
              <ThreadFollowButton threadId={messageId} isFollowing={isFollowingThread} />
            )}
            {!isTauri && (
              <Tooltip content={t("shell.openInNewTab")}>
                <LinkButton
                  variant="ghost"
                  aria-label={t("shell.openInNewTab")}
                  className="size-7.5 px-0 [&_svg]:size-4"
                  to="/app/$workspaceId/$channelId/thread/$messageId"
                  params={{ channelId, messageId, workspaceId }}
                  target="_blank"
                >
                  <IconExternalLink aria-hidden />
                </LinkButton>
              </Tooltip>
            )}
          </>
        ),
        key: `thread-${messageId}`,
        title: t("shell.rightPanel.thread"),
      };
    }
    return null;
  })();

  return { close, content };
};
