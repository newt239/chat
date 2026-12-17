import { useContext } from "react";

import { useQuery } from "@connectrpc/connect-query";
import {
  IconBellOff,
  IconChevronsDown,
  IconNote,
  IconDots,
  IconInfoCircle,
  IconPin,
  IconStar,
  IconStarFilled,
  IconUser,
  IconUsers,
} from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { BackButton } from "#/components/block/BackButton/BackButton.tsx";
import { MobileStackContext } from "#/components/block/BackButton/mobileStack.ts";
import { Avatar } from "#/components/ui/Avatar/Avatar.tsx";
import { IconButton } from "#/components/ui/IconButton/IconButton.tsx";
import { IconToggleButton } from "#/components/ui/IconToggleButton/IconToggleButton.tsx";
import { Menu } from "#/components/ui/Menu/Menu.tsx";
import { MenuItemLink } from "#/components/ui/MenuItemLink/MenuItemLink.tsx";
import { MenuSeparator } from "#/components/ui/MenuSeparator/MenuSeparator.tsx";
import { focusRing } from "#/components/ui/styles/styles.ts";
import { Tooltip } from "#/components/ui/Tooltip/Tooltip.tsx";
import { DMAvatar } from "#/features/channel/components/DMAvatar.tsx";
import { dmName } from "#/features/channel/utils/dmName.ts";
import { useDisplayName } from "#/features/member/hooks/useDisplayName.ts";
import { useUserNote } from "#/features/member/hooks/useUserNote.ts";
import { DirectMessageType } from "#/gen/chat/v1/direct_message_service_pb.ts";
import { PinService } from "#/gen/chat/v1/pin_service_pb.ts";
import { useIsMobile } from "#/hooks/useMediaQuery.ts";
import { openPanel } from "#/lib/overlaySearch.ts";

import { useChannelAggregation } from "../hooks/useChannelAggregation";
import { useChannelListActions } from "../hooks/useChannelListActions";
import { useChannelMembers } from "../hooks/useChannelMembers";
import { useNextUnreadChannel } from "../hooks/useNextUnreadChannel";
import { ChannelLinkBar } from "./ChannelLinkBar";
import { ChannelMenuItems } from "./ChannelMenuItems";
import { ChannelName } from "./ChannelName";
import { DescendantsToggle } from "./DescendantsToggle";

import type { Channel } from "#/gen/chat/v1/channel_service_pb.ts";
import type { DirectMessage } from "#/gen/chat/v1/direct_message_service_pb.ts";
import type { PanelSearch } from "#/lib/overlaySearch.ts";

type ChannelHeaderProps = {
  workspaceId: string;
  channelId: string;
  // DM のときは channel が、チャンネルのときは dm が undefined
  channel: Channel | undefined;
  dm: DirectMessage | undefined;
};

export const ChannelHeader = ({ workspaceId, channelId, channel, dm }: ChannelHeaderProps) => {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  // ピンの操作や WebSocket のイベントで一覧ごと invalidate して更新する
  const { data: pinsCount = 0 } = useQuery(
    PinService.method.listPins,
    { channelId },
    { select: (res) => res.messages.length },
  );
  const { descendants, includesDescendants, setIncludesDescendants } = useChannelAggregation(
    workspaceId,
    channelId,
  );
  const { data: members = [] } = useChannelMembers(channelId);
  const { setStarred } = useChannelListActions(workspaceId);
  const displayName = useDisplayName();
  const { goNext, nextId } = useNextUnreadChannel(workspaceId);

  const isStarred = channel?.isStarred ?? dm?.isStarred ?? false;
  const isMuted = channel?.isMuted ?? dm?.isMuted ?? false;
  const isGroupDM = dm?.type === DirectMessageType.GROUP_DM;
  const [partner] = dm?.type === DirectMessageType.DM ? dm.members : [];
  // 1 対 1 の DM では相手に付けたメモをトピックの位置に出す
  const { data: note } = useUserNote(partner?.userId ?? null);
  const memo = note?.memo;
  const descendantsToggle = descendants.length > 0 && (
    <DescendantsToggle
      count={descendants.length}
      isSelected={includesDescendants}
      onChange={setIncludesDescendants}
    />
  );
  const openRightPanel = (panel: PanelSearch) => {
    void navigate({ search: openPanel(panel), to: "." });
  };
  // タイトルを押すと、1 対 1 の DM は相手のプロフィール、グループ DM はメンバー、チャンネルは情報を開く
  const infoPanel: PanelSearch = partner
    ? { profile: partner.userId }
    : { panel: dm ? "members" : "info" };
  const mobileStack = useContext(MobileStackContext);

  if (!channel && !dm) {
    return <header className="h-12 shrink-0 border-b border-border" />;
  }

  return (
    <>
      <header
        // モバイルでは左へのスワイプでも同じ情報を開く
        ref={() => {
          mobileStack?.setForward(() => {
            openRightPanel(infoPanel);
          });
          return () => {
            mobileStack?.setForward(null);
          };
        }}
        className="flex h-12 shrink-0 items-center gap-1.5 border-b border-border pr-2.5 pl-4.5 max-md:pl-3"
      >
        <BackButton />
        <IconToggleButton
          label={t("shell.channelMenu.star")}
          isSelected={isStarred}
          className="max-md:hidden data-selected:bg-transparent data-selected:text-mention-bar data-selected:data-hovered:bg-hover"
          onChange={(starred) => {
            setStarred(channelId, starred);
          }}
        >
          {isStarred ? <IconStarFilled /> : <IconStar />}
        </IconToggleButton>
        <Button
          onPress={() => {
            openRightPanel(infoPanel);
          }}
          className={`flex min-w-0 shrink cursor-pointer items-center gap-1 rounded-md px-1 py-0.5 text-title font-bold whitespace-nowrap data-hovered:bg-hover [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted ${focusRing}`}
        >
          {channel ? (
            <ChannelName name={channel.name} isPrivate={channel.isPrivate} />
          ) : (
            dm && (
              <>
                <DMAvatar dm={dm} size={22} />
                <span className="min-w-0 truncate">{dmName(dm, displayName)}</span>
              </>
            )
          )}
        </Button>
        {isMuted && (
          <Tooltip content={t("shell.channel.muted")}>
            <Button
              aria-label={t("shell.channel.muted")}
              className="grid cursor-default place-items-center text-subtle [&_svg]:size-4"
            >
              <IconBellOff />
            </Button>
          </Tooltip>
        )}
        {!isMobile && descendantsToggle}
        <p className="m-0 flex min-w-0 flex-1 items-center gap-1 truncate pl-1.5 text-label font-normal text-muted max-md:invisible [&_svg]:size-3.5 [&_svg]:shrink-0">
          {channel?.description}
          {isGroupDM && t("dm.groupCount", { count: dm.members.length + 1 })}
          {memo && (
            <>
              <IconNote aria-label={t("member.note.memo")} role="img" />
              <span className="truncate" title={memo}>
                {memo}
              </span>
            </>
          )}
        </p>
        {(channel !== undefined || isGroupDM) && members.length > 0 && (
          <Button
            aria-label={t("shell.rightPanel.members")}
            onPress={() => {
              openRightPanel({ panel: "members" });
            }}
            className={`flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border max-md:hidden border-border py-0.5 pr-2 pl-0.75 text-xs text-muted tabular-nums data-hovered:bg-hover ${focusRing}`}
          >
            <span className="flex [&>*+*]:-ml-1.5 [&>*]:ring-2 [&>*]:ring-surface">
              {members.slice(0, 3).map((member) => (
                <Avatar
                  key={member.userId}
                  name={displayName(member.userId, member.displayName)}
                  src={member.avatarUrl}
                  size={20}
                />
              ))}
            </span>
            {members.length}
          </Button>
        )}
        {isMobile && nextId !== undefined && (
          <IconButton label={t("shell.channel.nextUnread")} onPress={goNext}>
            <IconChevronsDown />
          </IconButton>
        )}
        <IconButton
          label={t("shell.rightPanel.pins")}
          onPress={() => {
            openRightPanel({ panel: "pins" });
          }}
        >
          <IconPin />
          {pinsCount > 0 && (
            <span className="absolute top-px right-0 font-mono text-caption leading-none font-semibold text-muted">
              {pinsCount > 99 ? "99+" : pinsCount}
            </span>
          )}
        </IconButton>
        {channel && (
          <IconButton
            label={t("shell.rightPanel.channelInfo")}
            onPress={() => {
              openRightPanel({ panel: "info" });
            }}
          >
            <IconInfoCircle />
          </IconButton>
        )}
        {partner && (
          <IconButton
            label={t("shell.rightPanel.profile")}
            onPress={() => {
              openRightPanel({ profile: partner.userId });
            }}
          >
            <IconUser />
          </IconButton>
        )}
        <Menu
          trigger={
            <IconButton label={t("shell.channelMenu.more")}>
              <IconDots />
            </IconButton>
          }
        >
          <ChannelMenuItems
            workspaceId={workspaceId}
            channelId={channelId}
            isStarred={isStarred}
            isMuted={isMuted}
          />
          <MenuSeparator />
          <MenuItemLink icon={<IconUsers />} to="." search={openPanel({ panel: "members" })}>
            {t("shell.rightPanel.members")}
          </MenuItemLink>
        </Menu>
      </header>
      {isMobile && descendantsToggle && (
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-3.5 py-1.5 text-xs text-muted">
          {descendantsToggle}
          {t("channel.aggregate.count", { count: descendants.length })}
        </div>
      )}
      {channel && !isMobile && <ChannelLinkBar channelId={channelId} />}
    </>
  );
};
