import { useId, useState } from "react";
import type { ReactNode } from "react";

import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { DateTimeField } from "#/components/ui/DateTimeField/DateTimeField.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { useDateFormat } from "#/hooks/useDateFormat.ts";

type ScheduleDialogProps = {
  onClose: () => void;
  title: string;
  initialDate: Date;
  // children の入力欄の値は formData で受け取る
  onConfirm: (scheduledAt: Date, formData: FormData) => void;
  isPending: boolean;
  // 日時の上に出す欄（予約の編集で本文を直すときなど）
  children?: ReactNode;
};

// 送信日時を選ぶダイアログ。過去の日時で確定しようとしたらエラーを出す
export const ScheduleDialog = ({
  onClose,
  title,
  initialDate,
  onConfirm,
  isPending,
  children,
}: ScheduleDialogProps) => {
  const { t } = useTranslation();
  const { timeZone } = useDateFormat();
  const [scheduledAt, setScheduledAt] = useState(initialDate);
  const [isPast, setIsPast] = useState(false);
  const formId = useId();

  return (
    <Dialog
      isOpen
      onOpenChange={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} isPending={isPending}>
            {t("schedule.dialog.confirm")}
          </Button>
        </>
      }
    >
      <Form
        id={formId}
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (scheduledAt.getTime() <= Date.now()) {
            setIsPast(true);
            return;
          }
          onConfirm(scheduledAt, new FormData(event.currentTarget));
        }}
      >
        {children}
        <DateTimeField
          label={t("schedule.dialog.field")}
          timeZone={timeZone}
          value={scheduledAt}
          onChange={(next) => {
            setScheduledAt(next);
            setIsPast(false);
          }}
          errorMessage={isPast ? t("schedule.dialog.past") : undefined}
        />
      </Form>
    </Dialog>
  );
};
