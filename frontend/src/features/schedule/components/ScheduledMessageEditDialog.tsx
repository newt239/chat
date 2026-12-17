import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { useTranslation } from "react-i18next";

import { TextArea } from "#/components/ui/TextArea/TextArea.tsx";
import { useMentionCodec } from "#/features/mention/hooks/useMentionCodec.ts";
import { formField } from "#/lib/formField.ts";
import { toDate } from "#/lib/timestamp.ts";

import { useScheduledMessageActions } from "../hooks/useScheduledMessages";
import { ScheduleDialog } from "./ScheduleDialog";

import type { ScheduledMessage } from "#/gen/chat/v1/scheduled_message_service_pb.ts";

type ScheduledMessageEditDialogProps = {
  message: ScheduledMessage;
  onClose: () => void;
};

// 開いている間だけ描画し、本文は ID 記法を名前に戻した状態から編集する
export const ScheduledMessageEditDialog = ({
  message,
  onClose,
}: ScheduledMessageEditDialogProps) => {
  const { t } = useTranslation();
  const { decode, encode } = useMentionCodec();
  const { update } = useScheduledMessageActions();

  return (
    <ScheduleDialog
      onClose={onClose}
      title={t("schedule.list.editTitle")}
      initialDate={toDate(message.scheduledAt)}
      isPending={update.isPending}
      onConfirm={(scheduledAt, formData) => {
        update.mutate(
          {
            body: encode(formField(formData, "body")),
            id: message.id,
            scheduledAt: timestampFromDate(scheduledAt),
          },
          { onSuccess: onClose },
        );
      }}
    >
      <TextArea
        name="body"
        label={t("schedule.list.body")}
        defaultValue={decode(message.body)}
        rows={4}
      />
    </ScheduleDialog>
  );
};
