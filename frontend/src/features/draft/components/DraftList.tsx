import { useQuery } from "@connectrpc/connect-query";
import { IconPencil } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

import { EmptyState } from "#/components/ui/EmptyState/EmptyState.tsx";
import { Skeleton } from "#/components/ui/Skeleton/Skeleton.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { useConversationLabel } from "#/features/channel/hooks/useConversationLabel.ts";
import { DraftService } from "#/gen/chat/v1/draft_service_pb.ts";
import { toastError } from "#/lib/toastError.ts";

import { useDraftMutation } from "../hooks/useDraftMutation";
import { DraftListItem } from "./DraftListItem";

type DraftListProps = {
  workspaceId: string;
};

export const DraftList = ({ workspaceId }: DraftListProps) => {
  const { t } = useTranslation();
  const { data: drafts, isLoading } = useQuery(
    DraftService.method.listDrafts,
    { workspaceId },
    { select: (res) => res.drafts },
  );
  const labelOf = useConversationLabel(workspaceId);
  const deleteDraft = useDraftMutation(DraftService.method.deleteDraft);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }
  if (!drafts || drafts.length === 0) {
    return (
      <EmptyState
        icon={<IconPencil />}
        title={t("draft.list.empty")}
        description={t("draft.list.emptyHint")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2 p-3">
      {drafts.map((draft) => (
        <DraftListItem
          key={draft.id}
          workspaceId={workspaceId}
          draft={draft}
          label={labelOf(draft.channelId)}
          onDelete={() => {
            deleteDraft.mutate(
              { channelId: draft.channelId, parentId: draft.parentId },
              {
                onError: toastError,
                onSuccess: () => {
                  toast(t("draft.list.deleted"), { tone: "success" });
                },
              },
            );
          }}
        />
      ))}
    </div>
  );
};
