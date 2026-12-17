import { useState } from "react";

import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { IconPlus, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Checkbox } from "#/components/ui/Checkbox/Checkbox.tsx";
import { DateTimeField } from "#/components/ui/DateTimeField/DateTimeField.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { IconButton } from "#/components/ui/IconButton/IconButton.tsx";
import { SegmentedControl } from "#/components/ui/SegmentedControl/SegmentedControl.tsx";
import { Switch } from "#/components/ui/Switch/Switch.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { PollInputSchema, PollMode } from "#/gen/chat/v1/message_pb.ts";
import { useDateFormat } from "#/hooks/useDateFormat.ts";
import { atHourDaysLater } from "#/lib/zonedDate.ts";

import type { PollInput } from "#/gen/chat/v1/message_pb.ts";

type PollComposerDialogProps = {
  onClose: () => void;
  onConfirm: (poll: PollInput) => void;
};

const modes = ["text", "date"] as const;

/** 投票を組み立てる。日程調整では日時の候補を並べる */
export const PollComposerDialog = ({ onClose, onConfirm }: PollComposerDialogProps) => {
  const { t } = useTranslation();
  const { timeZone } = useDateFormat();
  const daysLater = (days: number, hour: number) =>
    atHourDaysLater(new Date(), timeZone, { days, hour });
  const [mode, setMode] = useState<(typeof modes)[number]>("text");
  const [question, setQuestion] = useState("");
  // 文字の候補と日時の候補は同じ位置に持ち、モードに応じて片方だけを使う
  const [options, setOptions] = useState([
    { allDay: false, at: daysLater(1, 19), label: "" },
    { allDay: false, at: daysLater(2, 19), label: "" },
  ]);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState(() => daysLater(1, 18));
  const [isSubmitted, setIsSubmitted] = useState(false);

  const filledLabels = options.map(({ label }) => label.trim()).filter((label) => label !== "");
  const isQuestionMissing = question.trim() === "";
  const isOptionsShort = mode === "text" && filledLabels.length < 2;
  const isDeadlinePast = hasDeadline && deadline <= new Date();
  const updateOption = (index: number, patch: Partial<(typeof options)[number]>) => {
    setOptions((current) =>
      current.map((option, i) => (i === index ? { ...option, ...patch } : option)),
    );
  };

  const submit = () => {
    setIsSubmitted(true);
    if (isQuestionMissing || isOptionsShort || isDeadlinePast) {
      return;
    }
    onConfirm(
      create(PollInputSchema, {
        allowMultiple,
        anonymous,
        closesAt: hasDeadline ? timestampFromDate(deadline) : undefined,
        mode: mode === "text" ? PollMode.TEXT : PollMode.DATE,
        options:
          mode === "text"
            ? filledLabels.map((label) => ({ label }))
            : options.map(({ at, allDay }) => ({ allDay, startsAt: timestampFromDate(at) })),
        question: question.trim(),
      }),
    );
    onClose();
  };

  return (
    <Dialog
      isOpen
      onOpenChange={onClose}
      title={t("poll.create")}
      size="md"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onPress={submit}>{t("poll.submit")}</Button>
        </>
      }
    >
      <SegmentedControl
        label={t("poll.mode")}
        options={modes.map((value) => ({
          label: t(value === "text" ? "poll.textMode" : "poll.dateMode"),
          value,
        }))}
        value={mode}
        onChange={setMode}
      />
      <TextField
        label={t("poll.question")}
        value={question}
        onChange={setQuestion}
        isRequired
        maxLength={300}
        errorMessage={isSubmitted && isQuestionMissing ? t("poll.questionRequired") : undefined}
      />
      <div className="flex flex-col gap-2">
        {options.map((option, index) => (
          // 選択肢は並び替えないため、位置を key にする
          // oxlint-disable-next-line react/no-array-index-key
          <div key={index} className="flex items-end gap-2">
            {mode === "text" ? (
              <TextField
                className="flex-1"
                label={t("poll.option", { number: index + 1 })}
                value={option.label}
                maxLength={100}
                onChange={(label) => {
                  updateOption(index, { label });
                }}
              />
            ) : (
              <>
                <DateTimeField
                  label={t("poll.optionDate", { number: index + 1 })}
                  timeZone={timeZone}
                  value={option.at}
                  onChange={(at) => {
                    updateOption(index, { at });
                  }}
                />
                <Checkbox
                  className="mb-2"
                  isSelected={option.allDay}
                  onChange={(allDay) => {
                    updateOption(index, { allDay });
                  }}
                >
                  {t("poll.allDay")}
                </Checkbox>
              </>
            )}
            {options.length > 2 && (
              <IconButton
                label={t("poll.removeOption", { number: index + 1 })}
                onPress={() => {
                  setOptions((current) => current.filter((_, i) => i !== index));
                }}
              >
                <IconX />
              </IconButton>
            )}
          </div>
        ))}
        {isSubmitted && isOptionsShort && (
          <p className="m-0 text-caption text-danger">{t("poll.optionsRequired")}</p>
        )}
        {options.length < 20 && (
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onPress={() => {
              setOptions((current) => [
                ...current,
                { allDay: false, at: daysLater(current.length + 1, 19), label: "" },
              ]);
            }}
          >
            <IconPlus aria-hidden />
            {t("poll.addOption")}
          </Button>
        )}
      </div>
      <Switch isSelected={allowMultiple} onChange={setAllowMultiple}>
        {t("poll.allowMultiple")}
      </Switch>
      <Switch isSelected={anonymous} onChange={setAnonymous}>
        {t("poll.anonymous")}
      </Switch>
      <Switch isSelected={hasDeadline} onChange={setHasDeadline}>
        {t("poll.deadline")}
      </Switch>
      {hasDeadline && (
        <DateTimeField
          label={t("poll.deadlineLabel")}
          timeZone={timeZone}
          value={deadline}
          onChange={setDeadline}
          errorMessage={isSubmitted && isDeadlinePast ? t("poll.deadlinePast") : undefined}
        />
      )}
    </Dialog>
  );
};
