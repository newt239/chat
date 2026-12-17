import { useMutation, useQuery } from "@connectrpc/connect-query";
import { getRouteApi } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { Link } from "#/components/ui/Link/Link.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { useCompleteLogin } from "#/features/auth/hooks/useCompleteLogin.ts";
import { AuthService } from "#/gen/chat/v1/auth_service_pb.ts";
import { InvitationService } from "#/gen/chat/v1/invitation_service_pb.ts";
import { formField } from "#/lib/formField.ts";

import { AuthCard } from "./AuthCard";
import { AuthMethods } from "./AuthMethods";
import { PasswordAuthForm } from "./PasswordAuthForm";

const inviteRoute = getRouteApi("/invite/$token");

// 招待リンクの受け口。Google でログインするか、パスワードを設定してアカウントを作る
export const InvitationAccept = () => {
  const { t } = useTranslation();
  const { token } = inviteRoute.useParams();
  const invitation = useQuery(InvitationService.method.getInvitation, { token });
  const signUp = useMutation(AuthService.method.signUpWithInvitation, {
    onSuccess: useCompleteLogin(null),
  });

  const footer = (
    <>
      {t("auth.invite.hasAccount")} <Link to="/login">{t("auth.login.title")}</Link>
    </>
  );

  if (invitation.isPending) {
    return null;
  }
  if (invitation.isError) {
    return (
      <AuthCard title={t("auth.invite.linkTitle")} footer={footer}>
        <p role="alert" className="m-0 text-center text-caption text-danger">
          {t("auth.invite.notFound")}
        </p>
      </AuthCard>
    );
  }
  const { workspaceName, email } = invitation.data;

  return (
    <AuthCard title={t("auth.invite.title", { workspace: workspaceName })} footer={footer}>
      <p className="m-0 text-caption text-muted">{t("auth.invite.lead", { email })}</p>
      <AuthMethods
        workspaceId={null}
        passwordForm={
          <PasswordAuthForm
            onSubmit={(data) => {
              signUp.mutate({
                displayName: formField(data, "displayName"),
                password: formField(data, "password"),
                token,
              });
            }}
            error={signUp.error}
            isPending={signUp.isPending}
            submitLabel={t("auth.invite.submit")}
          >
            <p className="m-0 text-caption text-muted">{t("auth.invite.passwordLead")}</p>
            <TextField
              label={t("auth.displayName")}
              name="displayName"
              autoComplete="nickname"
              isRequired
            />
            <TextField
              label={t("auth.password")}
              name="password"
              description={t("auth.passwordRule")}
              type="password"
              autoComplete="new-password"
              minLength={8}
              isRequired
            />
          </PasswordAuthForm>
        }
      />
    </AuthCard>
  );
};
