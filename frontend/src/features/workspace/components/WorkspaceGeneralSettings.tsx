import { useState } from "react";

import { useNavigate } from "@tanstack/react-router";
import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { IconImageField } from "#/components/block/IconImageField/IconImageField.tsx";
import { AlertDialog } from "#/components/ui/AlertDialog/AlertDialog.tsx";
import { Button } from "#/components/ui/Button/Button.tsx";
import { Checkbox } from "#/components/ui/Checkbox/Checkbox.tsx";
import { TextArea } from "#/components/ui/TextArea/TextArea.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { isAdminRole } from "#/features/workspace/hooks/useIsWorkspaceAdmin.ts";
import { useWorkspaceMutation } from "#/features/workspace/hooks/useWorkspace.ts";
import { ImagePurpose } from "#/gen/chat/v1/image_service_pb.ts";
import { WorkspaceRole, WorkspaceService } from "#/gen/chat/v1/workspace_service_pb.ts";
import { formField } from "#/lib/formField.ts";
import { toastError } from "#/lib/toastError.ts";

import type { Workspace as WorkspaceSummary } from "#/gen/chat/v1/workspace_service_pb.ts";

type WorkspaceGeneralSettingsProps = {
  workspace: WorkspaceSummary;
};

// 名前・説明・公開設定。編集は管理者以上、削除はオーナーだけ（API 側でも同じ制限）
export const WorkspaceGeneralSettings = ({ workspace }: WorkspaceGeneralSettingsProps) => {
  const { t } = useTranslation();
  const update = useWorkspaceMutation(WorkspaceService.method.updateWorkspace);
  const remove = useWorkspaceMutation(WorkspaceService.method.deleteWorkspace);
  const navigate = useNavigate();
  const isOwner = workspace.role === WorkspaceRole.OWNER;
  const canEdit = isAdminRole(workspace.role);

  // アイコンの頭文字に使うため、名前だけは入力中の値を持つ
  const [name, setName] = useState(workspace.name);
  const [iconUrl, setIconUrl] = useState(workspace.iconUrl ?? "");
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <Form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          update.mutate({
            description: formField(data, "description"),
            iconUrl,
            isPublic: data.has("isPublic"),
            name,
            workspaceId: workspace.id,
          });
        }}
      >
        {canEdit && (
          <IconImageField
            label={t("workspace.settings.icon")}
            name={name || workspace.name}
            value={iconUrl}
            onChange={setIconUrl}
            purpose={ImagePurpose.WORKSPACE_ICON}
            workspaceId={workspace.id}
          />
        )}
        <TextField
          name="name"
          label={t("workspace.settings.name")}
          defaultValue={workspace.name}
          onChange={setName}
          isRequired
          isDisabled={!canEdit}
        />
        <TextArea
          name="description"
          label={t("workspace.settings.description")}
          defaultValue={workspace.description}
          rows={2}
          isDisabled={!canEdit}
        />
        <Checkbox name="isPublic" defaultSelected={workspace.isPublic} isDisabled={!canEdit}>
          {t("workspace.settings.isPublic")}
        </Checkbox>
        {canEdit ? (
          <div className="flex items-center justify-end gap-3">
            {update.isError && (
              <p className="m-0 flex-1 text-caption text-danger">{update.error.message}</p>
            )}
            <Button type="submit" isPending={update.isPending}>
              {t("common.save")}
            </Button>
          </div>
        ) : (
          <p className="m-0 text-caption text-muted">{t("workspace.settings.adminOnly")}</p>
        )}
      </Form>

      {isOwner && (
        <section className="flex flex-wrap items-center gap-3 rounded-lg border border-danger p-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <b className="text-body-strong text-danger">{t("workspace.settings.delete")}</b>
            <span className="text-caption text-muted">
              {t("workspace.settings.deleteDescription")}
            </span>
          </div>
          <Button
            variant="danger"
            onPress={() => {
              setIsDeleteConfirming(true);
            }}
          >
            {t("common.delete")}
          </Button>
        </section>
      )}

      <AlertDialog
        isOpen={isDeleteConfirming}
        onOpenChange={setIsDeleteConfirming}
        title={t("workspace.settings.deleteConfirm", { name: workspace.name })}
        confirmLabel={t("common.delete")}
        tone="danger"
        isPending={remove.isPending}
        onConfirm={() => {
          remove.mutate(
            { workspaceId: workspace.id },
            {
              onError: toastError,
              onSuccess: () => {
                setIsDeleteConfirming(false);
                void navigate({ to: "/app" });
              },
            },
          );
        }}
      >
        {t("workspace.settings.deleteDescription")}
      </AlertDialog>
    </div>
  );
};
