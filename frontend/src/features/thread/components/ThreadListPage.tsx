import { IconMessages } from "@tabler/icons-react";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { PageHeader } from "#/components/block/PageHeader/PageHeader.tsx";
import { EmptyState } from "#/components/ui/EmptyState/EmptyState.tsx";
import { Skeleton } from "#/components/ui/Skeleton/Skeleton.tsx";
import { ThreadCard } from "#/features/thread/components/ThreadCard.tsx";
import { useParticipatingThreads } from "#/features/thread/hooks/useParticipatingThreads.ts";
import { useLoadMoreRef } from "#/hooks/useLoadMoreRef.ts";

export const ThreadListPage = () => {
  const { t } = useTranslation();
  const { workspaceId } = useParams({ from: "/app/$workspaceId" });
  const participating = useParticipatingThreads(workspaceId);
  const { data: threads, isLoading, isError, isFetchingNextPage } = participating;
  const loadMoreRef = useLoadMoreRef(participating);

  return (
    <>
      <PageHeader icon={<IconMessages />} title={t("shell.nav.threads")} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4.5 py-3 max-md:px-2.5">
        {isLoading ? (
          <Skeleton className="h-32 w-full rounded-lg" />
        ) : isError ? (
          <p role="alert" className="m-0 p-4 text-caption text-danger">
            {t("thread.list.failed")}
          </p>
        ) : threads === undefined || threads.length === 0 ? (
          <EmptyState
            icon={<IconMessages />}
            title={t("thread.list.emptyTitle")}
            description={t("thread.list.emptyDescription")}
          />
        ) : (
          threads.map((thread) => (
            <ThreadCard key={thread.threadId} workspaceId={workspaceId} thread={thread} />
          ))
        )}
        <div ref={loadMoreRef}>
          {isFetchingNextPage && <Skeleton className="h-32 w-full rounded-lg" />}
        </div>
      </div>
    </>
  );
};
