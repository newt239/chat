import { useId, useState } from "react";

import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { formField } from "#/lib/formField.ts";

import { useUserGroupActions } from "../hooks/useUserGroups";

import type { UserGroup } from "#/gen/chat/v1/user_group_service_pb.ts";

type UserGroupDialogProps = {
  workspaceId: string;
  // null なら作成、あればそのグループを編集する
  group: UserGroup | null;
  // 保存したときはそのグループの ID を渡す
  onClose: (savedGroupId: string | null) => void;
};

export const UserGroupDialog = ({ workspaceId, group, onClose }: UserGroupDialogProps) => {
  const { t } = useTranslation();
  const { create, update } = useUserGroupActions();
  const formId = useId();
  // 名前の入力例を入力中の名前で出す
  const [name, setName] = useState(group?.name ?? "");
  const failed = [create, update].find((mutation) => mutation.isError);

  return (
    <Dialog
      isOpen
      onOpenChange={() => {
        onClose(null);
      }}
      title={t(group ? "userGroup.editTitle" : "userGroup.createLabel")}
      footer={
        <>
          <Button
            variant="secondary"
            onPress={() => {
              onClose(null);
            }}
          >
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} isPending={create.isPending || update.isPending}>
            {t(group ? "common.save" : "userGroup.create")}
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
          const input = {
            description: formField(data, "description").trim(),
            name: formField(data, "name").trim(),
          };
          if (group) {
            update.mutate(
              { ...input, groupId: group.id },
              {
                onSuccess: () => {
                  toast(t("userGroup.updated", { name: input.name }));
                  onClose(group.id);
                },
              },
            );
            return;
          }
          create.mutate(
            { ...input, workspaceId },
            {
              onSuccess: ({ userGroup }) => {
                toast(t("userGroup.created", { name: input.name }));
                onClose(userGroup?.id ?? null);
              },
            },
          );
        }}
      >
        <TextField
          name="name"
          label={t("userGroup.name")}
          placeholder={t("userGroup.createPlaceholder")}
          description={t("userGroup.nameHint", { name: name.trim() || "group" })}
          defaultValue={group?.name}
          onChange={setName}
          validate={(value) => (value.trim() === "" ? t("userGroup.nameRequired") : null)}
          isRequired
        />
        <TextField
          name="description"
          label={t("userGroup.description")}
          defaultValue={group?.description}
        />
      </Form>
      {failed && <p className="m-0 text-caption text-danger">{failed.error.message}</p>}
    </Dialog>
  );
};
