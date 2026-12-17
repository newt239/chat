import { useAttachmentUrl } from "../hooks/useAttachmentUrl";
import { MAX_HEIGHT, MAX_WIDTH } from "../utils/imageBox";

import type { MessageAttachment } from "#/gen/chat/v1/message_pb.ts";

type VideoAttachmentProps = {
  attachment: MessageAttachment;
};

export const VideoAttachment = ({ attachment }: VideoAttachmentProps) => {
  const { width, height, thumbnail } = attachment.media ?? {};
  const ratio = width && height ? width / height : 16 / 9;
  const { url, onMediaError } = useAttachmentUrl(attachment.id, false);
  const { url: posterUrl } = useAttachmentUrl(thumbnail ? attachment.id : null, true);

  return (
    // oxlint-disable-next-line jsx-a11y/media-has-caption -- 利用者が上げた動画に字幕はない
    <video
      controls
      preload="none"
      src={url}
      poster={posterUrl}
      aria-label={attachment.fileName}
      onError={onMediaError}
      className="max-w-full rounded-lg border border-border bg-media"
      style={{ aspectRatio: ratio, width: Math.min(MAX_WIDTH, Math.round(MAX_HEIGHT * ratio)) }}
    />
  );
};
