import { Code, ConnectError } from "@connectrpc/connect";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { toastError } from "#/lib/toastError.ts";

vi.mock("#/components/ui/ToastRegion/toast.ts", () => ({ toast: vi.fn() }));

describe("toastError", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  test("サーバーのメッセージを出す", () => {
    toastError(new ConnectError("権限がありません", Code.PermissionDenied));
    expect(toast).toHaveBeenCalledWith("権限がありません", { tone: "danger" });
  });

  test("メッセージがなければ共通の文言を出す", () => {
    toastError(new ConnectError("", Code.Internal));
    expect(toast).toHaveBeenCalledWith("操作できませんでした", { tone: "danger" });
  });
});
