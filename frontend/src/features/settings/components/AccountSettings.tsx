import { useState } from "react";

import { useMutation } from "@connectrpc/connect-query";
import { Form } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { AlertDialog } from "#/components/ui/AlertDialog/AlertDialog.tsx";
import { Button } from "#/components/ui/Button/Button.tsx";
import { LinkButton } from "#/components/ui/LinkButton/LinkButton.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { LogoutConfirmDialog } from "#/features/auth/components/LogoutConfirmDialog.tsx";
import { usePushNotifications } from "#/features/notification/hooks/usePushNotifications.ts";
import { UserService } from "#/gen/chat/v1/user_service_pb.ts";
import { useMe } from "#/hooks/useMe.ts";
import { formField } from "#/lib/formField.ts";
import { openPanel } from "#/lib/overlaySearch.ts";
import { signOut } from "#/lib/session.ts";
import { toastError } from "#/lib/toastError.ts";

import { SettingRow } from "./SettingRow";

export const AccountSettings = () => {
  const { t } = useTranslation();
  const { data: user } = useMe();
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  // 変更後はサーバー側の全セッションが失効する
  const updatePassword = useMutation(UserService.method.updatePassword);
  const { disable: disablePush } = usePushNotifications();
  const deleteAccount = useMutation(UserService.method.deleteMe, {
    onError: (error) => {
      setIsDeleteConfirming(false);
      toastError(error);
    },
    onSuccess: async () => {
      await disablePush();
      signOut();
    },
  });

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col">
        <SettingRow title={t("settings.account.profile")} description={null}>
          <LinkButton variant="secondary" to="." search={openPanel({ profile: user?.id })}>
            {t("settings.account.openProfile")}
          </LinkButton>
        </SettingRow>
        <SettingRow title={t("auth.email")} description={user?.email ?? null}>
          <Button
            variant="secondary"
            onPress={() => {
              setIsLoggingOut(true);
            }}
          >
            {t("shell.me.logout")}
          </Button>
        </SettingRow>
        <LogoutConfirmDialog isOpen={isLoggingOut} onOpenChange={setIsLoggingOut} />
      </section>

      <Form
        className="flex max-w-sm flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          updatePassword.mutate(
            {
              currentPassword: formField(data, "currentPassword"),
              newPassword: formField(data, "newPassword"),
            },
            {
              onSuccess: () => {
                form.reset();
                toast(t("settings.account.passwordChanged"), { tone: "success" });
              },
            },
          );
        }}
      >
        <h3 className="m-0 text-body-strong">{t("settings.account.password")}</h3>
        <TextField
          label={t("settings.account.currentPassword")}
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          isRequired
        />
        <TextField
          label={t("settings.account.newPassword")}
          description={t("auth.passwordRule")}
          type="password"
          name="newPassword"
          autoComplete="new-password"
          minLength={8}
          isRequired
          errorMessage={updatePassword.isError ? updatePassword.error.message : undefined}
        />
        <Button type="submit" className="self-start" isPending={updatePassword.isPending}>
          {t("settings.account.changePassword")}
        </Button>
      </Form>

      <section className="flex flex-wrap items-center gap-3 rounded-lg border border-danger p-3">
        <div className="flex min-w-40 flex-1 flex-col [word-break:auto-phrase]">
          <b className="text-body-strong text-danger">{t("settings.account.delete")}</b>
          <span className="text-caption text-muted">{t("settings.account.deleteDescription")}</span>
        </div>
        <Button
          variant="danger"
          onPress={() => {
            setIsDeleteConfirming(true);
          }}
        >
          {t("common.delete")}
        </Button>
      </section>
      <AlertDialog
        isOpen={isDeleteConfirming}
        onOpenChange={setIsDeleteConfirming}
        title={t("settings.account.deleteConfirm")}
        confirmLabel={t("common.delete")}
        tone="danger"
        isPending={deleteAccount.isPending}
        onConfirm={() => {
          deleteAccount.mutate({});
        }}
      >
        {t("settings.account.deleteDescription")}
      </AlertDialog>
    </div>
  );
};
