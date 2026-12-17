import { IconLock } from "@tabler/icons-react";
import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { TextArea } from "#/components/ui/TextArea/TextArea.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { formField } from "#/lib/formField.ts";

import { useUpdateUserNote } from "../hooks/useUserNote";

type UserNoteEditorProps = {
  targetUserId: string;
  // 未設定なら表示名をプレースホルダーに出す
  displayName: string;
  initialNickname: string;
  initialMemo: string;
};

// 自分だけに見えるニックネームとメモ。両方を空にして保存すると削除される
export const UserNoteEditor = ({
  targetUserId,
  displayName,
  initialNickname,
  initialMemo,
}: UserNoteEditorProps) => {
  const { t } = useTranslation();
  const update = useUpdateUserNote();

  return (
    <Form
      className="flex flex-col gap-2.5 border-b border-border px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        update.mutate(
          {
            memo: formField(data, "memo").trim(),
            nickname: formField(data, "nickname").trim(),
            targetUserId,
          },
          {
            onSuccess: () => {
              toast(t("member.note.saved"));
            },
          },
        );
      }}
    >
      <h4 className="m-0 flex items-center gap-1 text-xs font-semibold text-muted [&_svg]:size-3.5">
        <IconLock aria-hidden />
        {t("member.note.title")}
      </h4>
      <TextField
        name="nickname"
        label={t("member.note.nickname")}
        placeholder={displayName}
        defaultValue={initialNickname}
        maxLength={50}
      />
      <TextArea
        name="memo"
        label={t("member.note.memo")}
        placeholder={t("member.note.memoPlaceholder")}
        defaultValue={initialMemo}
        rows={4}
        maxLength={2000}
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" isPending={update.isPending}>
          {t("common.save")}
        </Button>
      </div>
      {update.isError && <p className="m-0 text-caption text-danger">{update.error.message}</p>}
    </Form>
  );
};
