import { useState } from "react";

import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { Switch } from "#/components/ui/Switch/Switch.tsx";
import { TextArea } from "#/components/ui/TextArea/TextArea.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import {
  lastSegment,
  parentPath,
  validateChannelPath,
} from "#/features/channel/utils/channelPath.ts";
import { formField } from "#/lib/formField.ts";

import { useUpdateChannel } from "../hooks/useChannel";
import { ChannelNameField } from "./ChannelNameField";

import type { Channel } from "#/gen/chat/v1/channel_service_pb.ts";

type ChannelSettingsPanelProps = {
  workspaceId: string;
  channel: Channel;
};

// 名前はパスの末尾だけを編集させ、親のパスは固定の接頭辞として見せる
export const ChannelSettingsPanel = ({ workspaceId, channel }: ChannelSettingsPanelProps) => {
  const { t } = useTranslation();
  const update = useUpdateChannel(workspaceId);
  const parent = parentPath(channel.name);
  const [segment, setSegment] = useState(lastSegment(channel.name));

  const nameError = segment.includes("/") ? "invalid" : validateChannelPath(segment, []);
  const name = parent === null ? segment : `${parent}/${segment}`;

  return (
    <Form
      className="flex flex-col gap-3 px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (nameError !== null) {
          return;
        }
        const data = new FormData(event.currentTarget);
        update.mutate(
          {
            channelId: channel.id,
            description: formField(data, "description"),
            isPrivate: data.has("isPrivate"),
            name,
          },
          {
            onSuccess: () => {
              toast(t("channel.settings.saved"), { tone: "success" });
            },
          },
        );
      }}
    >
      <h4 className="m-0 text-xs font-semibold text-muted">{t("channel.settings.title")}</h4>
      <ChannelNameField
        label={t("channel.settings.name")}
        prefix={parent === null ? "#" : `#${parent}/`}
        value={segment}
        onChange={setSegment}
        description={t("channel.settings.nameHint")}
        errorMessage={nameError === null ? null : t(`channel.name.${nameError}`, { name })}
        placeholder=""
      />
      <TextArea
        name="description"
        label={t("channel.settings.description")}
        defaultValue={channel.description}
      />
      <Switch name="isPrivate" defaultSelected={channel.isPrivate}>
        {t("channel.settings.private")}
      </Switch>
      <div className="flex justify-end">
        <Button type="submit" isPending={update.isPending}>
          {t("common.save")}
        </Button>
      </div>
      {update.isError && (
        <p role="alert" className="m-0 text-caption text-danger">
          {update.error.message}
        </p>
      )}
    </Form>
  );
};
