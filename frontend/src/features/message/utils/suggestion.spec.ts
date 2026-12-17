import { describe, expect, test } from "vite-plus/test";

import {
  applySuggestion,
  findCommand,
  findSuggestionQuery,
  rankByQuery,
  unescapeCommand,
} from "./suggestion";

describe("findSuggestionQuery", () => {
  test("行頭や空白の後の @ と # をカーソルまで検索語にする", () => {
    expect(findSuggestionQuery("@al", 3, false)).toEqual({ query: "al", start: 0, trigger: "@" });
    expect(findSuggestionQuery("see #dev/fr", 11, false)).toEqual({
      query: "dev/fr",
      start: 4,
      trigger: "#",
    });
    expect(findSuggestionQuery("hi @", 4, false)).toEqual({ query: "", start: 3, trigger: "@" });
    expect(findSuggestionQuery("@山田", 3, false)).toEqual({
      query: "山田",
      start: 0,
      trigger: "@",
    });
  });

  test("コマンドは許可したときだけ、先頭の / を検索語にする", () => {
    expect(findSuggestionQuery("/rem", 4, true)).toEqual({ query: "rem", start: 0, trigger: "/" });
    expect(findSuggestionQuery("/rem", 4, false)).toBeNull();
    expect(findSuggestionQuery("/remind me", 10, true)).toBeNull();
  });

  test("単語の途中や空白を挟んだ後は候補を出さない", () => {
    expect(findSuggestionQuery("mail@example", 12, false)).toBeNull();
    expect(findSuggestionQuery("@alice hello", 12, false)).toBeNull();
  });
});

describe("applySuggestion", () => {
  test("検索語を置き換えて空白を足し、カーソルをその後ろに置く", () => {
    const text = "hi @al and more";
    const query = findSuggestionQuery(text, 6, false);
    expect(query && applySuggestion({ cursor: 6, query, text, value: "@Alice" })).toEqual({
      cursor: 10,
      text: "hi @Alice  and more",
    });
  });
});

describe("rankByQuery", () => {
  test("前方一致を先に並べ、一致しないものは除く", () => {
    const names = ["dev/backend", "backend", "design", "general"];
    expect(rankByQuery(names, "back", (name) => name)).toEqual(["backend", "dev/backend"]);
    expect(rankByQuery(names, "", (name) => name)).toEqual(names);
  });
});

describe("findCommand", () => {
  test("先頭の既知のコマンドだけを見つける", () => {
    expect(findCommand("/remind me 資料 10分後")).toBe("remind");
    expect(findCommand("/remind")).toBe("remind");
    expect(findCommand("/unknown x")).toBeNull();
    expect(findCommand("//remind me")).toBeNull();
    expect(findCommand("text /remind")).toBeNull();
  });
});

describe("unescapeCommand", () => {
  test("「//」で始まる入力は先頭の「/」を 1 つ外す", () => {
    expect(unescapeCommand("//remind はコマンドです")).toBe("/remind はコマンドです");
    expect(unescapeCommand("/path")).toBe("/path");
  });
});
