import { useId, useState } from "react";

import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { CopyableUrl } from "#/components/block/CopyableUrl/CopyableUrl.tsx";
import { IconImageField } from "#/components/block/IconImageField/IconImageField.tsx";
import { AlertDialog } from "#/components/ui/AlertDialog/AlertDialog.tsx";
import { Button } from "#/components/ui/Button/Button.tsx";
import { Checkbox } from "#/components/ui/Checkbox/Checkbox.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { Select } from "#/components/ui/Select/Select.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { useChannels } from "#/features/channel/hooks/useChannel.ts";
import { AppPermission } from "#/gen/chat/v1/app_service_pb.ts";
import { ImagePurpose } from "#/gen/chat/v1/image_service_pb.ts";
import { apiBaseUrl } from "#/lib/api/createTransport.ts";
import { formField } from "#/lib/formField.ts";

import { useAppActions } from "../hooks/useApps";

import type { App } from "#/gen/chat/v1/app_service_pb.ts";

type AppDialogProps = {
  workspaceId: string;
  // null なら新規作成、あればそのアプリを編集する
  app: App | null;
  // 新規作成のときの既定の投稿先。チャンネルから開いたときはそのチャンネル
  initialChannelId: string | null;
  onClose: () => void;
};

const NO_CHANNEL = "";

// 画面に並べる順と、辞書の app.permissions.* のキー
const appPermissionKeys = [
  [AppPermission.POST_JOINED_CHANNELS, "postJoinedChannels"],
  [AppPermission.POST_PUBLIC_CHANNELS, "postPublicChannels"],
  [AppPermission.POST_THREAD_REPLIES, "postThreadReplies"],
  [AppPermission.OUTGOING_WEBHOOK, "outgoingWebhook"],
] as const;

const appWebhookUrl = (appId: string, token: string) =>
  new URL(`/webhooks/${appId}/${token}`, apiBaseUrl).href;

export const AppDialog = ({ workspaceId, app, initialChannelId, onClose }: AppDialogProps) => {
  const { t } = useTranslation();
  const { data: channels = [] } = useChannels(workspaceId);
  const formId = useId();
  // アイコンの頭文字に使うため、名前だけは入力中の値を持つ
  const [name, setName] = useState(app?.name ?? "");
  const [avatarUrl, setAvatarUrl] = useState(app?.avatarUrl ?? "");
  const [permissions, setPermissions] = useState<AppPermission[]>(
    app?.permissions ?? [AppPermission.POST_JOINED_CHANNELS],
  );
  const [defaultChannelId, setDefaultChannelId] = useState(
    app ? (app.defaultChannelId ?? NO_CHANNEL) : (initialChannelId ?? NO_CHANNEL),
  );
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  // 発行・再発行した直後だけ URL を表示する。サーバーはトークンをハッシュでしか持たないため再表示できない
  const [revealedUrl, setRevealedUrl] = useState<string | null>(null);
  const { create, regenerate, remove, update } = useAppActions();
  const hasOutgoing = permissions.includes(AppPermission.OUTGOING_WEBHOOK);
  const failed = [create, update, regenerate, remove].find((mutation) => mutation.isError);
  // DM には参加できないため、投稿先には公開・非公開チャンネルだけを出す
  const channelOptions = [
    { label: t("app.defaultChannelNone"), value: NO_CHANNEL },
    ...channels.map((channel) => ({ label: `#${channel.name}`, value: channel.id })),
  ];

  const togglePermission = (permission: AppPermission, isSelected: boolean) => {
    setPermissions((current) =>
      isSelected ? [...current, permission] : current.filter((value) => value !== permission),
    );
  };

  const save = (data: FormData) => {
    const settings = {
      avatarUrl: avatarUrl || undefined,
      defaultChannelId: defaultChannelId || undefined,
      description: formField(data, "description").trim() || undefined,
      name: formField(data, "name").trim(),
      outgoingUrl: hasOutgoing ? formField(data, "outgoingUrl").trim() : undefined,
      permissions,
    };
    if (app) {
      update.mutate(
        { appId: app.id, settings },
        {
          onSuccess: () => {
            toast(t("app.updated"));
            onClose();
          },
        },
      );
      return;
    }
    create.mutate(
      { settings, workspaceId },
      {
        onSuccess: (res) => {
          toast(t("app.created"));
          setRevealedUrl(appWebhookUrl(res.app?.id ?? "", res.token));
        },
      },
    );
  };

  const title = app ? t("app.editTitle") : t("app.createTitle");

  if (revealedUrl !== null) {
    return (
      <Dialog
        isOpen
        onOpenChange={onClose}
        title={title}
        size="md"
        footer={<Button onPress={onClose}>{t("app.done")}</Button>}
      >
        <p className="m-0 rounded-md bg-accent-soft px-3 py-2 text-caption text-accent-text">
          {t("app.urlOnce")}
        </p>
        <span className="text-xs font-semibold text-muted">{t("app.url")}</span>
        <CopyableUrl url={revealedUrl} />
        <span className="text-xs font-semibold text-muted">{t("app.example")}</span>
        <pre className="m-0 overflow-x-auto rounded-md border border-border bg-sunken px-2 py-1.5 font-mono text-xs whitespace-pre">
          {`curl -X POST -H 'Content-Type: application/json' \\\n  -d '{"text": "Hello", "channel_id": "<任意>", "thread_id": "<任意>"}' \\\n  ${revealedUrl}`}
        </pre>
      </Dialog>
    );
  }

  return (
    <Dialog
      isOpen
      onOpenChange={onClose}
      title={title}
      size="md"
      footer={
        <>
          {app && (
            <Button
              variant="ghost"
              className="mr-auto text-danger"
              onPress={() => {
                setIsDeleteOpen(true);
              }}
            >
              {t("common.delete")}
            </Button>
          )}
          <Button variant="secondary" onPress={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} isPending={create.isPending || update.isPending}>
            {app ? t("common.save") : t("app.submit")}
          </Button>
        </>
      }
    >
      <p className="m-0 text-caption text-muted">{t("app.hint")}</p>
      <Form
        id={formId}
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          save(new FormData(event.currentTarget));
        }}
      >
        <TextField
          name="name"
          label={t("app.name")}
          placeholder={t("app.namePlaceholder")}
          defaultValue={app?.name}
          onChange={setName}
          isRequired
          maxLength={80}
          validate={(value) => (value.trim() === "" ? t("app.nameRequired") : null)}
        />
        <TextField
          name="description"
          label={t("app.description")}
          defaultValue={app?.description}
          maxLength={500}
        />
        <IconImageField
          label={t("app.avatar")}
          name={name.trim() || t("app.namePlaceholder")}
          value={avatarUrl}
          onChange={setAvatarUrl}
          purpose={ImagePurpose.APP_ICON}
          workspaceId={workspaceId}
        />
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1 text-xs font-semibold text-muted">
            {t("app.permissions.label")}
          </legend>
          {appPermissionKeys.map(([permission, key]) => (
            <Checkbox
              key={key}
              isSelected={permissions.includes(permission)}
              onChange={(isSelected) => {
                togglePermission(permission, isSelected);
              }}
            >
              <span className="flex flex-col">
                {t(`app.permissions.${key}`)}
                <small className="text-caption text-muted">{t(`app.permissions.${key}Hint`)}</small>
              </span>
            </Checkbox>
          ))}
        </fieldset>
        {hasOutgoing && (
          <TextField
            name="outgoingUrl"
            label={t("app.outgoingUrl")}
            placeholder="https://example.com/webhook"
            type="url"
            defaultValue={app?.outgoingUrl}
            isRequired
            validate={(value) => (value.trim() === "" ? t("app.outgoingUrlRequired") : null)}
          />
        )}
        {app?.outgoingSecret && (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-muted">{t("app.outgoingSecret")}</span>
            <CopyableUrl url={app.outgoingSecret} />
            <small className="text-caption text-muted">{t("app.outgoingSecretHint")}</small>
          </div>
        )}
        <Select
          label={t("app.defaultChannel")}
          description={t("app.defaultChannelHint")}
          options={channelOptions}
          value={defaultChannelId}
          onChange={setDefaultChannelId}
        />
      </Form>
      {app && (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          isPending={regenerate.isPending}
          onPress={() => {
            regenerate.mutate(
              { appId: app.id },
              {
                onSuccess: (res) => {
                  toast(t("app.regenerated"));
                  setRevealedUrl(appWebhookUrl(app.id, res.token));
                },
              },
            );
          }}
        >
          {t("app.regenerate")}
        </Button>
      )}
      {failed && <p className="m-0 text-caption text-danger">{failed.error.message}</p>}
      {app && (
        <AlertDialog
          isOpen={isDeleteOpen}
          onOpenChange={setIsDeleteOpen}
          title={t("app.delete.title", { name: app.name })}
          confirmLabel={t("common.delete")}
          tone="danger"
          isPending={remove.isPending}
          onConfirm={() => {
            remove.mutate(
              { appId: app.id },
              {
                onSuccess: () => {
                  toast(t("app.delete.done"));
                  onClose();
                },
              },
            );
          }}
        >
          {t("app.delete.body")}
        </AlertDialog>
      )}
    </Dialog>
  );
};
