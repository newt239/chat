import { useMutation, useQuery } from "@connectrpc/connect-query";
import { getRouteApi } from "@tanstack/react-router";
import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";

import { Link } from "#/components/ui/Link/Link.tsx";
import { TextField } from "#/components/ui/TextField/TextField.tsx";
import { useCompleteLogin } from "#/features/auth/hooks/useCompleteLogin.ts";
import { AuthService } from "#/gen/chat/v1/auth_service_pb.ts";
import { WorkspaceService } from "#/gen/chat/v1/workspace_service_pb.ts";
import { formField } from "#/lib/formField.ts";
import { sessionAtom } from "#/providers/store/store.ts";

import { AuthCard } from "./AuthCard";
import { AuthMethods } from "./AuthMethods";
import { JoinAsMember } from "./JoinAsMember";
import { PasswordAuthForm } from "./PasswordAuthForm";

const joinRoute = getRouteApi("/join/$workspaceId");

// 新規登録を許可したワークスペースの参加リンクの受け口。未ログインならアカウントを作って参加する
export const JoinWorkspace = () => {
  const { t } = useTranslation();
  const { workspaceId } = joinRoute.useParams();
  const info = useQuery(WorkspaceService.method.getWorkspaceSignupInfo, { workspaceId });
  const isAuthenticated = useAtomValue(sessionAtom) !== null;
  const signUp = useMutation(AuthService.method.signUp, {
    onSuccess: useCompleteLogin(workspaceId),
  });

  const footer = isAuthenticated ? null : (
    <>
      {t("auth.invite.hasAccount")} <Link to="/login">{t("auth.login.title")}</Link>
    </>
  );

  if (info.isPending) {
    return null;
  }
  if (info.isError) {
    return (
      <AuthCard title={t("auth.invite.linkTitle")} footer={footer}>
        <p role="alert" className="m-0 text-center text-caption text-danger">
          {t("auth.join.notFound")}
        </p>
      </AuthCard>
    );
  }
  const { name, emailSignupEnabled } = info.data;

  return (
    <AuthCard title={t("auth.join.title", { workspace: name })} footer={footer}>
      {isAuthenticated ? (
        <JoinAsMember workspaceId={workspaceId} />
      ) : (
        <>
          <p className="m-0 text-caption text-muted">
            {t(emailSignupEnabled ? "auth.join.lead" : "auth.join.leadGoogleOnly")}
          </p>
          <AuthMethods
            workspaceId={workspaceId}
            passwordForm={
              emailSignupEnabled ? (
                <PasswordAuthForm
                  onSubmit={(data) => {
                    signUp.mutate({
                      displayName: formField(data, "displayName"),
                      email: formField(data, "email"),
                      password: formField(data, "password"),
                      workspaceId,
                    });
                  }}
                  error={signUp.error}
                  isPending={signUp.isPending}
                  submitLabel={t("auth.join.signUp")}
                >
                  <TextField
                    label={t("auth.email")}
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="email@example.com"
                    isRequired
                  />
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
              ) : null
            }
          />
        </>
      )}
    </AuthCard>
  );
};
