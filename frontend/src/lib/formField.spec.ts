import { describe, expect, test } from "vite-plus/test";

import { formField } from "./formField";

describe("formField", () => {
  test("文字列の値を返し、なければ空文字を返す", () => {
    const data = new FormData();
    data.set("name", "alice");
    data.set("file", new File([""], "a.txt"));

    expect(formField(data, "name")).toBe("alice");
    expect(formField(data, "file")).toBe("");
    expect(formField(data, "missing")).toBe("");
  });
});
