import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vite-plus/test";

import "#/lib/i18n.ts";

// jsdom は matchMedia を実装していないため、どのメディアクエリにも一致しない実装で置き換える
vi.stubGlobal("matchMedia", (query: string) => ({
  addEventListener: () => {},
  matches: false,
  media: query,
  removeEventListener: () => {},
}));

// jsdom は IntersectionObserver を実装していないため、何も通知しない実装で置き換える
vi.stubGlobal(
  "IntersectionObserver",
  class {
    public observe() {}
    public disconnect() {}
  },
);

// jsdom は Web Locks API を実装していないため、ロックを取らずにそのまま実行する
Object.defineProperty(navigator, "locks", {
  value: { request: <T>(_name: string, callback: () => T) => Promise.resolve(callback()) },
});

// Node 26 の組み込み localStorage が jsdom のものを覆い隠し、未設定だと undefined になるため
const memoryStorage = new Map<string, string>();
vi.stubGlobal("localStorage", {
  clear: () => {
    memoryStorage.clear();
  },
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  key: (index: number) => [...memoryStorage.keys()][index] ?? null,
  get length() {
    return memoryStorage.size;
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, value);
  },
});

// globals: false では Testing Library の自動クリーンアップが登録されないため
afterEach(() => {
  cleanup();
});
