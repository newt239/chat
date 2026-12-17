import { useId } from "react";

import { useNavigate } from "@tanstack/react-router";
import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { TextArea } from "#/components/ui/TextArea/TextArea.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { WorkspaceService } from "#/gen/chat/v1/workspace_service_pb.ts";
import { formField } from "#/lib/formField.ts";

import { useWorkspaceMutation } from "../hooks/useWorkspace";

type CreateWorkspaceModalProps = {
  onClose: () => void;
};

// CreateWorkspaceRequest.id と同じ制約
const WORKSPACE_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,10}[a-z0-9]$/;

export const CreateWorkspaceModal = ({ onClose }: CreateWorkspaceModalProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const formId = useId();
  const createWorkspace = useWorkspaceMutation(WorkspaceService.method.createWorkspace);

  return (
    <Dialog
      isOpen
      onOpenChange={onClose}
      title={t("workspace.create.title")}
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} isPending={createWorkspace.isPending}>
            {t("workspace.create.submit")}
          </Button>
        </>
      }
    >
      <Form
        id={formId}
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const id = formField(data, "id");
          createWorkspace.mutate(
            {
              description: formField(data, "description") || undefined,
              id,
              name: formField(data, "name"),
            },
            {
              onSuccess: () => {
                void navigate({ params: { workspaceId: id }, to: "/app/$workspaceId" });
              },
            },
          );
        }}
      >
        <TextField
          name="id"
          label={t("workspace.create.id")}
          description={t("workspace.create.idDescription")}
          placeholder="team-dev"
          validate={(value) =>
            WORKSPACE_ID_PATTERN.test(value) ? null : t("workspace.create.idInvalid")
          }
          isRequired
        />
        <TextField name="name" label={t("workspace.create.name")} isRequired />
        <TextArea name="description" label={t("workspace.create.description")} />
        {createWorkspace.isError && (
          <p className="m-0 text-caption text-danger">{createWorkspace.error.message}</p>
        )}
      </Form>
    </Dialog>
  );
};
