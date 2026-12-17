import { useSyncExternalStore } from "react";

// iOS は interactive-widget に対応せずページごとずらすため、変わるたびに先頭へ戻してずれを消す
const subscribe = (onChange: () => void) => {
  const viewport = globalThis.visualViewport;
  if (!viewport) {
    return () => {};
  }
  const onResize = () => {
    globalThis.scrollTo(0, 0);
    onChange();
  };
  globalThis.scrollTo(0, 0);
  viewport.addEventListener("resize", onResize);
  return () => {
    viewport.removeEventListener("resize", onResize);
  };
};

// キーボードを除いた見える範囲の高さ。枠の高さを合わせてずれを戻す
export const useVisualViewport = () => {
  const height = useSyncExternalStore(subscribe, () => globalThis.visualViewport?.height);
  if (height === undefined) {
    return undefined;
  }
  // 見える範囲が 120px 以上縮んだらキーボードとみなす。アドレスバーの伸び縮みでは切り替えない
  return { height, keyboardOpen: globalThis.innerHeight - height > 120 };
};
