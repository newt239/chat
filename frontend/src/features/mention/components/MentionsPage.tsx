import { callUnaryMethod, createConnectQueryKey, useTransport } from "@connectrpc/connect-query";
import { IconAt } from "@tabler/icons-react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { PageHeader } from "#/components/block/PageHeader/PageHeader.tsx";
import { EmptyState } from "#/components/ui/EmptyState/EmptyState.tsx";
import { Skeleton } from "#/components/ui/Skeleton/Skeleton.tsx";
import { MentionService } from "#/gen/chat/v1/mention_service_pb.ts";
import { loadMoreRef } from "#/lib/loadMoreRef.ts";

import { MentionCard } from "./MentionCard";

import type { MentionCursor } from "#/gen/chat/v1/mention_service_pb.ts";

export const MentionsPage = () => {
  const { t } = useTranslation();
  const { workspaceId } = useParams({ from: "/app/$workspaceId" });
  const transport = useTransport();
  // connect-query の useInfiniteQuery は最初のカーソルに undefined を渡せないため、TanStack Query を直接使う
  const mentions = useInfiniteQuery({
    getNextPageParam: (res) => res.nextCursor,
    initialPageParam: undefined,
    queryFn: ({
      pageParam,
      signal,
    }: {
      pageParam: MentionCursor | undefined;
      signal: AbortSignal;
    }) =>
      callUnaryMethod(
        transport,
        MentionService.method.listMentions,
        { cursor: pageParam, limit: 20, workspaceId },
        { signal },
      ),
    queryKey: createConnectQueryKey({
      cardinality: "infinite",
      input: { workspaceId },
      schema: MentionService.method.listMentions,
      transport,
    }),
    select: (data) => data.pages.flatMap((page) => page.messages),
  });
  const { data: messages, isLoading, isError, isFetchingNextPage } = mentions;

  return (
    <>
      <PageHeader icon={<IconAt />} title={t("shell.nav.mentions")} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4.5 py-3 max-md:px-2.5">
        {isLoading ? (
          <Skeleton className="h-32 w-full rounded-lg" />
        ) : isError ? (
          <p role="alert" className="m-0 p-4 text-caption text-danger">
            {t("inbox.mention.failed")}
          </p>
        ) : messages === undefined || messages.length === 0 ? (
          <EmptyState
            icon={<IconAt />}
            title={t("inbox.mention.emptyTitle")}
            description={t("inbox.mention.emptyDescription")}
          />
        ) : (
          messages.map((message) => (
            <MentionCard key={message.id} workspaceId={workspaceId} message={message} />
          ))
        )}
        <div ref={loadMoreRef(mentions)}>
          {isFetchingNextPage && <Skeleton className="h-32 w-full rounded-lg" />}
        </div>
      </div>
    </>
  );
};
