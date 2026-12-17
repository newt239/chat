import { createConnectQueryKey, useMutation } from "@connectrpc/connect-query";
import { useQueryClient } from "@tanstack/react-query";

import { DraftService } from "#/gen/chat/v1/draft_service_pb.ts";

export const useDeleteDraft = () => {
  const queryClient = useQueryClient();
  return useMutation(DraftService.method.deleteDraft, {
    // 下書きの一覧と、各チャンネル・スレッドの下書きを取り直す
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: createConnectQueryKey({ cardinality: "finite", schema: DraftService }),
      }),
  });
};
