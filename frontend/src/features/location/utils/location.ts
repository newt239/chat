import type { MessageLocation } from "#/gen/chat/v1/message_pb.ts";

import type { TFunction } from "i18next";

export const formatCoordinates = (
  { latitude, longitude, accuracyMeters }: MessageLocation,
  t: TFunction,
) => {
  const coordinates = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  return accuracyMeters === undefined
    ? coordinates
    : `${coordinates} · ${t("location.accuracy", { meters: Math.round(accuracyMeters) })}`;
};
