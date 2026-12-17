import { useId, useState } from "react";

import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { formField } from "#/lib/formField.ts";
import { httpHost } from "#/lib/httpHost.ts";

import { useChannelLinkActions } from "../hooks/useChannelLinks";
import { ChannelLinkDeleteDialog } from "./ChannelLinkDeleteDialog";

import type { ChannelLink } from "#/gen/chat/v1/channel_link_service_pb.ts";

type ChannelLinkDialogProps = {
  channelId: string;
  // null なら追加、あればそのリンクを編集する
  link: ChannelLink | null;
  onClose: () => void;
};

export const ChannelLinkDialog = ({ channelId, link, onClose }: ChannelLinkDialogProps) => {
  const { t } = useTranslation();
  const formId = useId();
  // 入力中の URL のホスト名をタイトルの入力例に出す
  const [url, setUrl] = useState(link?.url ?? "https://");
  const [isDeleting, setIsDeleting] = useState(false);
  const { create, update } = useChannelLinkActions(channelId);
  const failed = [create, update].find((mutation) => mutation.isError);

  return (
    <Dialog
      isOpen
      onOpenChange={onClose}
      title={t(link ? "channel.links.editTitle" : "channel.links.addTitle")}
      footer={
        <>
          {link && (
            <Button
              variant="ghost"
              className="mr-auto text-danger"
              onPress={() => {
                setIsDeleting(true);
              }}
            >
              {t("common.delete")}
            </Button>
          )}
          <Button variant="secondary" onPress={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} isPending={create.isPending || update.isPending}>
            {t(link ? "common.save" : "channel.links.add")}
          </Button>
        </>
      }
    >
      <p className="m-0 text-caption text-muted">{t("channel.links.hint")}</p>
      <Form
        id={formId}
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const host = httpHost(formField(data, "url").trim());
          if (host === null) {
            return;
          }
          const input = {
            title: formField(data, "title").trim() || host,
            url: formField(data, "url").trim(),
          };
          const onSuccess = () => {
            toast(t(link ? "channel.links.updated" : "channel.links.added"));
            onClose();
          };
          if (link) {
            update.mutate({ ...input, linkId: link.id }, { onSuccess });
          } else {
            create.mutate({ ...input, channelId }, { onSuccess });
          }
        }}
      >
        <TextField
          name="url"
          label={t("channel.links.url")}
          type="url"
          defaultValue={link?.url ?? "https://"}
          onChange={setUrl}
          validate={(value) =>
            httpHost(value.trim()) === null ? t("channel.links.invalidUrl") : null
          }
          maxLength={2048}
        />
        <TextField
          name="title"
          label={t("channel.links.title")}
          placeholder={httpHost(url.trim()) ?? t("channel.links.titlePlaceholder")}
          description={t("channel.links.titleHint")}
          defaultValue={link?.title}
          maxLength={100}
        />
      </Form>
      {failed && <p className="m-0 text-caption text-danger">{failed.error.message}</p>}
      <ChannelLinkDeleteDialog
        channelId={channelId}
        link={isDeleting ? link : null}
        onClose={() => {
          setIsDeleting(false);
        }}
        onDeleted={onClose}
      />
    </Dialog>
  );
};
