import { IconUsers } from "@tabler/icons-react";

import { Link } from "#/components/ui/Link/Link.tsx";
import { navItemClassName } from "#/components/ui/styles/navTone.ts";
import { openPanel } from "#/lib/overlaySearch.ts";

import { useUserGroups } from "../hooks/useUserGroups";

type UserGroupNavListProps = {
  workspaceId: string;
};

// サイドバーのユーザーグループ。押すと右パネルに詳細を開く
export const UserGroupNavList = ({ workspaceId }: UserGroupNavListProps) => {
  const { data: groups = [] } = useUserGroups(workspaceId);

  return groups.map((group) => (
    <Link
      className={navItemClassName}
      key={group.id}
      to="."
      search={openPanel({ group: group.id })}
    >
      <IconUsers aria-hidden />
      <span className="min-w-0 flex-1 truncate">@{group.name}</span>
    </Link>
  ));
};
