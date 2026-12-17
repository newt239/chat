import { atom, createStore } from "jotai";
import { atomWithStorage } from "jotai/utils";

type Session = {
  accessToken: string;
  userId: string;
};

export const store = createStore();

// アクセストークンはメモリにだけ置く。リロード後は Cookie のリフレッシュトークンで取り直す
export const sessionAtom = atom<Session | null>(null);

export const myUserIdAtom = atom((get) => get(sessionAtom)?.userId ?? null);

// 前回開いていたワークスペース。ログイン直後や /app を開いたときの移動先にする
export const lastWorkspaceIdAtom = atomWithStorage<string | null>(
  "last-workspace-id",
  null,
  undefined,
  { getOnInit: true },
);
