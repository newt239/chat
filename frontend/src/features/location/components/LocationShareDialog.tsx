import { create } from "@bufbuild/protobuf";
import { IconLoader2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Dialog } from "#/components/ui/Dialog/Dialog.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { MessageLocationSchema } from "#/gen/chat/v1/message_pb.ts";
import { formField } from "#/lib/formField.ts";

import { formatCoordinates } from "../utils/location";

import type { MessageLocation } from "#/gen/chat/v1/message_pb.ts";

type LocationShareDialogProps = {
  onClose: () => void;
  onConfirm: (location: MessageLocation) => void;
};

// 開いている間だけ描画し、開くたびに現在地を取り直す
export const LocationShareDialog = ({ onClose, onConfirm }: LocationShareDialogProps) => {
  const { t } = useTranslation();
  const position = useQuery({
    gcTime: 0,
    queryFn: () =>
      new Promise<MessageLocation>((resolve, reject) => {
        if (!("geolocation" in navigator)) {
          reject(new Error("geolocation unavailable"));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => {
            resolve(
              create(MessageLocationSchema, {
                accuracyMeters: coords.accuracy,
                latitude: coords.latitude,
                longitude: coords.longitude,
              }),
            );
          },
          (error) => {
            // cause に、許可されなかったかどうかを入れる
            reject(new Error(error.message, { cause: error.code === error.PERMISSION_DENIED }));
          },
          { enableHighAccuracy: true, maximumAge: 30_000, timeout: 15_000 },
        );
      }),
    queryKey: ["currentPosition"],
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
    staleTime: 0,
  });
  const isLocating = position.isFetching;
  const location = isLocating ? undefined : position.data;

  return (
    <Dialog
      isOpen
      onOpenChange={onClose}
      title={t("location.share.title")}
      size="md"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="location-share" isDisabled={location === undefined}>
            {t("location.share.confirm")}
          </Button>
        </>
      }
    >
      <Form
        id="location-share"
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (location === undefined) {
            return;
          }
          onConfirm({
            ...location,
            label: formField(new FormData(event.currentTarget), "label").trim() || undefined,
          });
          onClose();
        }}
      >
        {isLocating ? (
          <span className="inline-flex items-center gap-1.5 text-caption text-muted [&_svg]:size-4">
            <IconLoader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
            {t("location.share.locating")}
          </span>
        ) : location === undefined ? (
          <span className="flex flex-wrap items-center gap-2 text-caption">
            <span role="alert" className="text-danger">
              {t(
                position.error?.cause === true
                  ? "location.share.denied"
                  : "location.share.unavailable",
              )}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onPress={() => {
                void position.refetch();
              }}
            >
              {t("location.share.retry")}
            </Button>
          </span>
        ) : (
          <p className="m-0 font-mono text-caption text-subtle tabular-nums">
            {formatCoordinates(location, t)}
          </p>
        )}
        <TextField
          name="label"
          label={t("location.share.label")}
          placeholder={t("location.share.labelPlaceholder")}
          maxLength={100}
        />
      </Form>
    </Dialog>
  );
};
