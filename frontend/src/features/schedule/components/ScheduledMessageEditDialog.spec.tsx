import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vite-plus/test";

import {
  ScheduledMessageSchema,
  ScheduledMessageService,
} from "#/gen/chat/v1/scheduled_message_service_pb.ts";
import { renderWithProviders } from "#/test/renderWithProviders.tsx";

import { ScheduledMessageEditDialog } from "./ScheduledMessageEditDialog";

import type { UpdateScheduledMessageRequest } from "#/gen/chat/v1/scheduled_message_service_pb.ts";

const future = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
future.setSeconds(0, 0);

describe("ScheduledMessageEditDialog", () => {
  test("開いたときの本文を入れ、直した本文で更新して閉じる", async () => {
    const update = vi.fn<(req: UpdateScheduledMessageRequest) => void>();
    const onClose = vi.fn<() => void>();
    await renderWithProviders(
      <ScheduledMessageEditDialog
        message={create(ScheduledMessageSchema, {
          body: "定例の議事録です",
          id: "s1",
          scheduledAt: timestampFromDate(future),
        })}
        onClose={onClose}
      />,
      "/app/ws1/drafts",
      (routes) => {
        routes.rpc(ScheduledMessageService.method.updateScheduledMessage, (req) => {
          update(req);
          return {};
        });
        routes.rpc(ScheduledMessageService.method.listScheduledMessages, () => ({
          scheduledMessages: [],
        }));
      },
    );

    const body = await screen.findByRole("textbox", { name: "本文" });
    expect(body).toHaveValue("定例の議事録です");
    await userEvent.type(body, "（改）");
    await userEvent.click(screen.getByRole("button", { name: "予約する" }));

    await waitFor(() => {
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({ body: "定例の議事録です（改）", id: "s1" }),
      );
    });
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });
});
