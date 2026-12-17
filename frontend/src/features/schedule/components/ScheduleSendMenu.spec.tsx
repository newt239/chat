import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { QueryWrapper } from "#/test/QueryWrapper.tsx";

import { ScheduleSendMenu } from "./ScheduleSendMenu";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 8, 29, 14, 0), shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ScheduleSendMenu", () => {
  test("プリセットを選ぶとその日時で予約する", async () => {
    const onSchedule = vi.fn<(scheduledAt: Date) => void>();
    render(<ScheduleSendMenu isDisabled={false} onSchedule={onSchedule} />, {
      wrapper: QueryWrapper,
    });

    await userEvent.click(screen.getByRole("button", { name: "送信を予約" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "明日の朝 9:00" }));

    expect(onSchedule).toHaveBeenCalledWith(new Date(2026, 8, 30, 9, 0));
  });

  test("日時を指定するダイアログから予約する", async () => {
    const onSchedule = vi.fn<(scheduledAt: Date) => void>();
    render(<ScheduleSendMenu isDisabled={false} onSchedule={onSchedule} />, {
      wrapper: QueryWrapper,
    });

    await userEvent.click(screen.getByRole("button", { name: "送信を予約" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "日時を指定…" }));
    await userEvent.click(screen.getByRole("button", { name: "予約する" }));

    expect(onSchedule).toHaveBeenCalledWith(new Date(2026, 8, 30, 9, 0));
  });

  test.each([
    ["月曜", new Date(2026, 8, 28, 8, 0)],
    ["日曜", new Date(2026, 9, 4, 20, 0)],
    ["火曜", new Date(2026, 8, 29, 14, 25, 40)],
  ])("%sなら次の月曜 9:00 は翌週・翌日の月曜になる", async (_, now) => {
    vi.setSystemTime(now);
    const onSchedule = vi.fn<(scheduledAt: Date) => void>();
    render(<ScheduleSendMenu isDisabled={false} onSchedule={onSchedule} />, {
      wrapper: QueryWrapper,
    });

    await userEvent.click(screen.getByRole("button", { name: "送信を予約" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "次の月曜 9:00" }));

    expect(onSchedule).toHaveBeenCalledWith(new Date(2026, 9, 5, 9, 0));
  });

  test("送信できないときは開けない", () => {
    render(<ScheduleSendMenu isDisabled onSchedule={vi.fn<(scheduledAt: Date) => void>()} />, {
      wrapper: QueryWrapper,
    });
    expect(screen.getByRole("button", { name: "送信を予約" })).toBeDisabled();
  });
});
