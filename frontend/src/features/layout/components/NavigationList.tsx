import { IconPlus, IconShieldCheck } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { Link } from "#/components/ui/Link/Link.tsx";
import { navItemClassName } from "#/components/ui/styles/navTone.ts";
import { ChannelCategoryMenu } from "#/features/channel/components/ChannelCategoryMenu.tsx";
import { ChannelList } from "#/features/channel/components/ChannelList.tsx";
import { ChannelSectionMenu } from "#/features/channel/components/ChannelSectionMenu.tsx";
import { DMList } from "#/features/channel/components/DMList.tsx";
import { useChannelCategories } from "#/features/channel/hooks/useChannelCategories.ts";
import { UserGroupNavList } from "#/features/userGroup/components/UserGroupNavList.tsx";
import { useIsWorkspaceAdmin } from "#/features/workspace/hooks/useIsWorkspaceAdmin.ts";
import { openDialog } from "#/lib/overlaySearch.ts";

import { SidebarSection } from "./SidebarSection";
import { StarredSection } from "./StarredSection";

type NavigationListProps = {
  workspaceId: string;
};

// サイドバーとモバイルのホームで共有する移動先の一覧。配色は親の --nav-* に従う
export const NavigationList = ({ workspaceId }: NavigationListProps) => {
  const { t } = useTranslation();
  const isAdmin = useIsWorkspaceAdmin(workspaceId);
  const navigate = useNavigate();
  const { data: categories = [] } = useChannelCategories(workspaceId);
  const categoryIds = categories.map((category) => category.id);
  const params = { workspaceId };

  return (
    <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-2">
      <StarredSection workspaceId={workspaceId} />
      {categories.map((category) => (
        <SidebarSection
          key={category.id}
          id={`category:${category.id}`}
          title={category.name}
          onAdd={null}
          menu={
            <ChannelCategoryMenu
              workspaceId={workspaceId}
              category={category}
              categoryIds={categoryIds}
            />
          }
        >
          <ChannelList workspaceId={workspaceId} categoryId={category.id} />
        </SidebarSection>
      ))}
      <SidebarSection
        id="channels"
        title={t("shell.sidebar.channels")}
        menu={<ChannelSectionMenu workspaceId={workspaceId} />}
        onAdd={{
          label: t("shell.sidebar.createChannel"),
          onPress: () => {
            void navigate({ search: openDialog({ dialog: "create-channel" }), to: "." });
          },
        }}
      >
        <ChannelList workspaceId={workspaceId} categoryId={null} />
        <Link className={navItemClassName} to="/app/$workspaceId/browse-channels" params={params}>
          <IconPlus aria-hidden />
          {t("shell.sidebar.browseChannels")}
        </Link>
      </SidebarSection>
      <SidebarSection
        id="dms"
        title={t("shell.sidebar.dms")}
        menu={null}
        onAdd={{
          label: t("shell.sidebar.createDM"),
          onPress: () => {
            void navigate({ search: openDialog({ dialog: "create-dm" }), to: "." });
          },
        }}
      >
        <DMList workspaceId={workspaceId} />
      </SidebarSection>
      <SidebarSection
        id="groups"
        title={t("userGroup.pageTitle")}
        menu={null}
        onAdd={
          isAdmin
            ? {
                label: t("userGroup.createLabel"),
                onPress: () => {
                  void navigate({ search: openDialog({ dialog: "create-group" }), to: "." });
                },
              }
            : null
        }
      >
        <UserGroupNavList workspaceId={workspaceId} />
      </SidebarSection>
      {isAdmin && (
        <SidebarSection
          id="workspace"
          title={t("shell.sidebar.workspace")}
          onAdd={null}
          menu={null}
        >
          <Link className={navItemClassName} to="/app/$workspaceId/admin" params={params}>
            <IconShieldCheck aria-hidden />
            {t("shell.nav.admin")}
          </Link>
        </SidebarSection>
      )}
    </nav>
  );
};
