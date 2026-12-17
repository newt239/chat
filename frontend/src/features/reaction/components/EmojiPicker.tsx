import { use } from "react";

import data from "@emoji-mart/data";
import en from "@emoji-mart/data/i18n/en.json";
import ja from "@emoji-mart/data/i18n/ja.json";
import Picker from "@emoji-mart/react";
import { useTranslation } from "react-i18next";

import { useCustomEmojiMap } from "#/features/customEmoji/hooks/useCustomEmojis.ts";
import { toCustomEmojiValue } from "#/features/customEmoji/utils/customEmoji.ts";
import { useIsMobile } from "#/hooks/useMediaQuery.ts";
import { usePreferences } from "#/hooks/usePreferences.ts";
import { ColorModeContext } from "#/providers/theme/colorMode.ts";

type EmojiPickerProps = {
  onEmojiSelect: (emoji: string) => void;
};

// カスタム絵文字は native を持たず、name に登録名が入る
type EmojiSelectEvent = {
  native?: string;
  name: string;
};

// 翻訳を同期的に渡す。取得を待つ間に初期化が重なると、カスタムの分類が二重に追加される
const i18n = { en, ja };

// 標準の絵文字と ID が重ならないよう接頭辞を付ける
const CUSTOM_ID_PREFIX = "custom-";

export const EmojiPicker = ({ onEmojiSelect }: EmojiPickerProps) => {
  const { t } = useTranslation();
  const { locale } = usePreferences();
  const colorMode = use(ColorModeContext);
  const isMobile = useIsMobile();
  const customEmojis = useCustomEmojiMap();
  const custom = [
    {
      emojis: [...customEmojis.values()].map((emoji) => ({
        id: `${CUSTOM_ID_PREFIX}${emoji.name}`,
        keywords: [emoji.name],
        name: emoji.name,
        skins: [{ src: emoji.imageUrl }],
      })),
      id: "custom",
      name: t("reaction.picker.custom"),
    },
  ];

  const picker = (
    <Picker
      data={data}
      custom={custom}
      onEmojiSelect={(emoji: EmojiSelectEvent) => {
        onEmojiSelect(emoji.native ?? toCustomEmojiValue(emoji.name));
      }}
      theme={colorMode}
      locale={locale}
      i18n={i18n[locale]}
      previewPosition="none"
      dynamicWidth={isMobile}
    />
  );
  // モバイルのシートでは枠と影を外し、幅いっぱいに広げる
  return isMobile ? (
    <div className="w-full [&_em-emoji-picker]:h-[min(420px,55dvh)] [&_em-emoji-picker]:w-full [&_em-emoji-picker]:[--border-radius:0] [&_em-emoji-picker]:[--shadow:none]">
      {picker}
    </div>
  ) : (
    picker
  );
};
