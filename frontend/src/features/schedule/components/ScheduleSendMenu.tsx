import { useState } from "react";

import { fromDate, getDayOfWeek, toCalendarDate } from "@internationalized/date";
import { IconCalendarEvent, IconChevronDown, IconClock } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

import { IconButton } from "#/components/ui/IconButton/IconButton.tsx";
import { Menu } from "#/components/ui/Menu/Menu.tsx";
import { MenuItem } from "#/components/ui/MenuItem/MenuItem.tsx";
import { MenuSeparator } from "#/components/ui/MenuSeparator/MenuSeparator.tsx";
import { useDateFormat } from "#/hooks/useDateFormat.ts";
import { atHourDaysLater } from "#/lib/zonedDate.ts";

import { ScheduleDialog } from "./ScheduleDialog";

type ScheduleSendMenuProps = {
  isDisabled: boolean;
  onSchedule: (scheduledAt: Date) => void;
};

// 送信ボタンの横のメニュー。よく使う日時か、任意の日時で送信を予約する
export const ScheduleSendMenu = ({ isDisabled, onSchedule }: ScheduleSendMenuProps) => {
  const { t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { timeZone } = useDateFormat();
  // 日付はプロフィールのタイムゾーンで数え、月曜は今日が月曜でも翌週にする
  const now = new Date();
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
  inOneHour.setSeconds(0, 0);
  // en-US では日曜が 0
  const dayOfWeek = getDayOfWeek(toCalendarDate(fromDate(now, timeZone)), "en-US");
  const presets = [
    { date: inOneHour, key: "inOneHour" },
    { date: atHourDaysLater(now, timeZone, { days: 1, hour: 9 }), key: "tomorrowMorning" },
    {
      date: atHourDaysLater(now, timeZone, { days: (8 - dayOfWeek) % 7 || 7, hour: 9 }),
      key: "nextMonday",
    },
  ] as const;

  return (
    <>
      <Menu
        placement="top end"
        trigger={
          <IconButton
            label={t("schedule.menu.label")}
            isDisabled={isDisabled}
            className="h-7 w-6 [&_svg]:size-3.5"
          >
            <IconChevronDown />
          </IconButton>
        }
      >
        {presets.map(({ key, date }) => (
          <MenuItem
            key={key}
            icon={<IconClock aria-hidden />}
            onAction={() => {
              onSchedule(date);
            }}
          >
            {t(`schedule.presets.${key}`)}
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem
          icon={<IconCalendarEvent aria-hidden />}
          onAction={() => {
            setIsDialogOpen(true);
          }}
        >
          {t("schedule.menu.custom")}
        </MenuItem>
      </Menu>
      {isDialogOpen && (
        <ScheduleDialog
          onClose={() => {
            setIsDialogOpen(false);
          }}
          title={t("schedule.dialog.title")}
          // 日時を指定するときは明日の朝を初期値にする
          initialDate={presets[1].date}
          isPending={false}
          onConfirm={(scheduledAt) => {
            setIsDialogOpen(false);
            onSchedule(scheduledAt);
          }}
        />
      )}
    </>
  );
};
