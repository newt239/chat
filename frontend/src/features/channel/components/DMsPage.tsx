import { IconEdit, IconMessageCircle } from "@tabler/icons-react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { PageHeader } from "#/components/block/PageHeader/PageHeader.tsx";
import { IconButton } from "#/components/ui/IconButton/IconButton.tsx";
import { mobileNavTone } from "#/components/ui/styles/navTone.ts";
import { cn } from "#/components/ui/styles/styles.ts";
import { DMList } from "#/features/channel/components/DMList.tsx";
import { openDialog } from "#/lib/overlaySearch.ts";

// モバイルの「DM」タブ
export const DMsPage = () => {
  const { t } = useTranslation();
  const { workspaceId } = useParams({ from: "/app/$workspaceId" });
  const navigate = useNavigate();

  return (
    <>
      <PageHeader icon={<IconMessageCircle />} title={t("shell.sidebar.dms")}>
        <IconButton
          label={t("shell.sidebar.createDM")}
          onPress={() => {
            void navigate({ search: openDialog({ dialog: "create-dm" }), to: "." });
          }}
        >
          <IconEdit />
        </IconButton>
      </PageHeader>
      <div
        className={cn(
          mobileNavTone,
          "flex min-h-0 flex-1 flex-col gap-px overflow-y-auto p-1.5 text-title font-normal [--nav-row:52px]",
        )}
      >
        <DMList workspaceId={workspaceId} />
      </div>
    </>
  );
};
