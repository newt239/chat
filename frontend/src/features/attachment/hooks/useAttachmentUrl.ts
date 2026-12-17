import { skipToken, useQuery } from "@connectrpc/connect-query";

import { AttachmentService } from "#/gen/chat/v1/attachment_service_pb.ts";

// 同じ添付を複数の場所で表示しても 1 回だけ取得する
export const useAttachmentUrl = (attachmentId: string | null, thumbnail: boolean) => {
  const { data, isError, isStale, refetch } = useQuery(
    AttachmentService.method.getDownloadUrl,
    attachmentId === null ? skipToken : { attachmentId, thumbnail },
    {
      refetchOnWindowFocus: false,
      select: (res) => res.url,
      // 署名付き URL の有効期限（5 分）より少し短い間だけ使い回す
      staleTime: 4 * 60 * 1000,
    },
  );
  return {
    isError,
    // <audio> や <video> が読めなかったとき、期限切れなら取り直す
    onMediaError: () => {
      if (isStale) {
        void refetch();
      }
    },
    url: data,
  };
};
