import { describe, expect, test } from "vite-plus/test";

import { httpHost } from "./httpHost";

describe("httpHost", () => {
  test("http と https の URL はホストを返す", () => {
    expect(httpHost("https://example.com/path")).toBe("example.com");
    expect(httpHost("http://localhost:3000")).toBe("localhost:3000");
  });

  test("それ以外のスキームや不正な URL は null", () => {
    expect(httpHost("javascript:alert(1)")).toBeNull();
    expect(httpHost("example.com")).toBeNull();
    expect(httpHost("")).toBeNull();
  });
});
