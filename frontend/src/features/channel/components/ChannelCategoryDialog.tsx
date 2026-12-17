import { useId } from "react";

import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { formField } from "#/lib/formField.ts";

import { useChannelCategoryActions } from "../hooks/useChannelCategories";

import type { ChannelCategory } from "#/gen/chat/v1/channel_category_service_pb.ts";

type ChannelCategoryDialogProps = {
  workspaceId: string;
  // null なら新しく作る
  category: ChannelCategory | null;
  // 作成後にそのカテゴリへ移すチャンネル
  assignChannelId: string | null;
  onClose: () => void;
};

export const ChannelCategoryDialog = ({
  workspaceId,
  category,
  assignChannelId,
  onClose,
}: ChannelCategoryDialogProps) => {
  const { t } = useTranslation();
  const formId = useId();
  const { create, setChannel, update } = useChannelCategoryActions(workspaceId);

  return (
    <Dialog
      isOpen
      onOpenChange={onClose}
      title={category === null ? t("channel.category.create") : t("channel.category.renameTitle")}
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} isPending={create.isPending || update.isPending}>
            {category === null ? t("channel.create.submit") : t("common.save")}
          </Button>
        </>
      }
    >
      <Form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          const name = formField(new FormData(event.currentTarget), "name").trim();
          if (name === "") {
            return;
          }
          if (category !== null) {
            update.mutate({ categoryId: category.id, name }, { onSuccess: onClose });
            return;
          }
          create.mutate(
            { name, workspaceId },
            {
              onSuccess: ({ category: created }) => {
                toast(t("channel.category.created", { name }), { tone: "success" });
                if (created !== undefined && assignChannelId !== null) {
                  setChannel.mutate({ categoryId: created.id, channelId: assignChannelId });
                }
                onClose();
              },
            },
          );
        }}
      >
        <TextField
          label={t("channel.category.name")}
          name="name"
          defaultValue={category?.name}
          maxLength={50}
          isRequired
        />
      </Form>
    </Dialog>
  );
};
