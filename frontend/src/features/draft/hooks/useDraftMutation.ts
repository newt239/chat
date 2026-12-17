import { createConnectQueryKey, useMutation } from "@connectrpc/connect-query";
import { useQueryClient } from "@tanstack/react-query";

import { DraftService } from "#/gen/chat/v1/draft_service_pb.ts";

import type { DescMessage, DescMethodUnary } from "@bufbuild/protobuf";

// 保存・削除のあとは、下書きの一覧と各チャンネル・スレッドの下書きを取り直す
export const useDraftMutation = <I extends DescMessage, O extends DescMessage>(
  method: DescMethodUnary<I, O>,
) => {
  const queryClient = useQueryClient();
  return useMutation(method, {
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: createConnectQueryKey({ cardinality: "finite", schema: DraftService }),
      }),
  });
};
