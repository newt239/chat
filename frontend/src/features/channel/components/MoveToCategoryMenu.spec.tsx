import { create } from "@bufbuild/protobuf";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "react-aria-components";
import { describe, expect, test, vi } from "vite-plus/test";

import { Menu } from "#/components/ui/Menu/Menu.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import {
  ChannelCategorySchema,
  ChannelCategoryService,
} from "#/gen/chat/v1/channel_category_service_pb.ts";
import { ChannelSchema } from "#/gen/chat/v1/channel_service_pb.ts";
import { renderWithProviders } from "#/test/renderWithProviders.tsx";

import { MoveToCategoryMenu } from "./MoveToCategoryMenu";

import type { SetChannelCategoryRequest } from "#/gen/chat/v1/channel_category_service_pb.ts";
import type { Channel } from "#/gen/chat/v1/channel_service_pb.ts";

const dev = create(ChannelSchema, { id: "dev", name: "dev" });
const frontend = create(ChannelSchema, { id: "fe", name: "dev/frontend", parentId: "dev" });
const backend = create(ChannelSchema, { id: "be", name: "dev/backend", parentId: "dev" });

vi.mock("#/components/ui/ToastRegion/toast.ts", () => ({ toast: vi.fn() }));

const setup = async (channel: Channel) => {
  const assigned = vi.fn<(req: SetChannelCategoryRequest) => void>();
  await renderWithProviders(
    <Menu trigger={<Button>開く</Button>}>
      <MoveToCategoryMenu workspaceId="ws1" channel={channel} channels={[dev, frontend, backend]} />
    </Menu>,
    "/app/ws1",
    (routes) => {
      routes.rpc(ChannelCategoryService.method.listChannelCategories, () => ({
        categories: [
          create(ChannelCategorySchema, { channelIds: ["dev"], id: "work", name: "仕事" }),
          create(ChannelCategorySchema, { channelIds: ["be"], id: "fun", name: "趣味" }),
        ],
      }));
      routes.rpc(ChannelCategoryService.method.setChannelCategory, (req) => {
        assigned(req);
        return {};
      });
    },
  );
  await userEvent.click(await screen.findByRole("button", { name: "開く" }));
  await userEvent.click(screen.getByRole("menuitem", { name: "カテゴリに移動" }));
  return assigned;
};

describe("MoveToCategoryMenu", () => {
  test("親の所属カテゴリに印を付け、選んだカテゴリへ移す", async () => {
    const assigned = await setup(frontend);
    const current = await screen.findByRole("menuitem", { name: "仕事" });
    expect(current.querySelector("svg")).not.toHaveClass("invisible");
    // 継承しているだけなので既定のカテゴリに戻しても変わらない
    expect(screen.getByRole("menuitem", { name: "チャンネル（既定）" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "趣味" }));

    await waitFor(() => {
      expect(assigned).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: "fun", channelId: "fe" }),
      );
    });
  });

  test("自分に割り当てがあれば既定のカテゴリに戻せる", async () => {
    const assigned = await setup(dev);
    await screen.findByRole("menuitem", { name: "仕事" });
    await userEvent.click(screen.getByRole("menuitem", { name: "チャンネル（既定）" }));

    await waitFor(() => {
      expect(assigned).toHaveBeenCalledWith(expect.objectContaining({ channelId: "dev" }));
    });
    expect(assigned.mock.lastCall?.[0].categoryId).toBeUndefined();
  });

  test("自分の割り当てを外すと親のカテゴリに移ったと知らせる", async () => {
    const assigned = await setup(backend);
    await screen.findByRole("menuitem", { name: "仕事" });
    await userEvent.click(screen.getByRole("menuitem", { name: "チャンネル（既定）" }));

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith("#dev/backend を「仕事」に移動しました");
    });
    expect(assigned.mock.lastCall?.[0].categoryId).toBeUndefined();
  });
});
