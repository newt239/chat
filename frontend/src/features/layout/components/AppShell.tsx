import { useEffect } from "react";

import { Outlet, useParams } from "@tanstack/react-router";

import { useChannelRealtimeSync } from "#/features/channel/hooks/useChannelRealtimeSync.ts";
import { useChannelViewersSync } from "#/features/channel/hooks/useChannelViewers.ts";
import { useCustomEmojiRealtimeSync } from "#/features/customEmoji/hooks/useCustomEmojiRealtimeSync.ts";
import { useDesktopNotifications } from "#/features/notification/hooks/useDesktopNotifications.ts";
import { useSyncPushToken } from "#/features/notification/hooks/usePushNotifications.ts";
import { useIsMobile } from "#/hooks/useMediaQuery.ts";
import { isTauri } from "#/lib/platform/platform.ts";

import { useGlobalShortcuts } from "../hooks/useGlobalShortcuts";
import { useUnreadSummary } from "../hooks/useUnreadSummary";
import { MobileShell } from "./MobileShell";
import { RightSidePanel } from "./RightSidePanel";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { WorkspaceDialogs } from "./WorkspaceDialogs";

type AppShellProps = {
  workspaceId: string;
};

// React Compiler はコンポーネント内の動的 import を扱えないため外に出す。Badging API がなければ何もしない
const setAppBadge = async (count: number) => {
  if (isTauri) {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    // Windows では対応していないため失敗しても無視する
    await getCurrentWindow()
      .setBadgeCount(count > 0 ? count : undefined)
      .catch(() => {});
    return;
  }
  if (!("setAppBadge" in navigator)) {
    return;
  }
  await (count > 0 ? navigator.setAppBadge(count) : navigator.clearAppBadge());
};

// ワークスペース内の画面の枠。デスクトップは上にトップバー、その下の地色の上にサイドバー・各ページ・右パネルを並べる
export const AppShell = ({ workspaceId }: AppShellProps) => {
  const isMobile = useIsMobile();
  const currentChannelId = useParams({
    select: (params) => params.channelId ?? null,
    strict: false,
  });
  useChannelRealtimeSync(workspaceId, currentChannelId);
  useDesktopNotifications(workspaceId, currentChannelId);
  useGlobalShortcuts(workspaceId);
  useChannelViewersSync();
  useCustomEmojiRealtimeSync(workspaceId);
  const { activityUnread, dmUnread } = useUnreadSummary(workspaceId);
  const unreadCount = activityUnread + dmUnread;
  useSyncPushToken();

  // インストールしたアプリのアイコンに未読数を出す
  useEffect(() => {
    void setAppBadge(unreadCount);
  }, [unreadCount]);

  return (
    <>
      {isMobile ? (
        <MobileShell workspaceId={workspaceId} />
      ) : (
        <div className="flex h-full flex-col overflow-clip bg-bg pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] font-sans text-text">
          <TopBar workspaceId={workspaceId} />
          <div className="flex min-h-0 flex-1 px-2 pb-2">
            <Sidebar workspaceId={workspaceId} />
            <main className="ml-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-clip rounded-lg bg-surface">
              <Outlet />
            </main>
            <RightSidePanel workspaceId={workspaceId} />
          </div>
        </div>
      )}
      <WorkspaceDialogs workspaceId={workspaceId} />
    </>
  );
};
