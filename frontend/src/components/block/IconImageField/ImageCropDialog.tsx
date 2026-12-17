import { useState } from "react";

import Cropper from "react-easy-crop";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { Slider } from "#/components/ui/Slider/Slider.tsx";
import { canvasToBlob } from "#/lib/canvasToBlob.ts";

import type { Area } from "react-easy-crop";

const OUTPUT_SIZE = 256;

type ImageCropDialogProps = {
  // 切り抜く画像の URL。null なら閉じている
  src: string | null;
  isPending: boolean;
  onCancel: () => void;
  onCrop: (image: Blob) => void;
};

// アイコン用に画像を正方形に切り抜く。ドラッグで位置、スライダーで拡大率を決める
export const ImageCropDialog = ({ src, isPending, onCancel, onCrop }: ImageCropDialogProps) => {
  const { t } = useTranslation();
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);

  // 256px 四方の WebP にする。書き出せないブラウザでは PNG になる
  const apply = async () => {
    if (src === null || area === null) {
      return;
    }
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    canvas
      .getContext("2d")
      ?.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    onCrop(await canvasToBlob(canvas, "image/webp", 0.9));
  };

  return (
    <Dialog
      isOpen={src !== null}
      onOpenChange={onCancel}
      title={t("ui.imageCrop.title")}
      footer={
        <>
          <Button variant="secondary" onPress={onCancel}>
            {t("common.cancel")}
          </Button>
          <Button
            isDisabled={area === null}
            isPending={isPending}
            onPress={() => {
              void apply();
            }}
          >
            {t("ui.imageCrop.apply")}
          </Button>
        </>
      }
    >
      <div className="relative h-72 overflow-hidden rounded-md bg-sunken">
        {src !== null && (
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={1}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => {
              setArea(pixels);
            }}
          />
        )}
      </div>
      <Slider
        label={t("ui.imageCrop.zoom")}
        value={zoom}
        minValue={1}
        maxValue={3}
        step={0.05}
        onChange={setZoom}
        onChangeEnd={setZoom}
      />
    </Dialog>
  );
};
