import { useState } from "react";

import { useMutation } from "@connectrpc/connect-query";
import { useTranslation } from "react-i18next";

import { useCompleteLogin } from "#/features/auth/hooks/useCompleteLogin.ts";
import { loadGoogleIdentity } from "#/features/auth/utils/googleIdentity.ts";
import { AuthService } from "#/gen/chat/v1/auth_service_pb.ts";
import { usePreferences } from "#/hooks/usePreferences.ts";

type GoogleSignInButtonProps = {
  clientId: string;
  // 参加リンクから来たときのワークスペース
  workspaceId: string | null;
};

// Google Identity Services が描画するボタン。受け取った ID トークンをサーバーで検証してログインする
export const GoogleSignInButton = ({ clientId, workspaceId }: GoogleSignInButtonProps) => {
  const { t } = useTranslation();
  const { locale } = usePreferences();
  const loginWithGoogle = useMutation(AuthService.method.loginWithGoogle, {
    onSuccess: useCompleteLogin(workspaceId),
  });
  const { mutate } = loginWithGoogle;
  const [loadFailed, setLoadFailed] = useState(false);

  // 設定が変わると ref が付け直され、ボタンを描き直す
  const renderGoogleButton = (container: HTMLDivElement) => {
    let active = true;
    loadGoogleIdentity().then(
      () => {
        if (!active) {
          return;
        }
        globalThis.google.accounts.id.initialize({
          callback: ({ credential }) => {
            mutate({ idToken: credential, workspaceId: workspaceId ?? undefined });
          },
          client_id: clientId,
        });
        globalThis.google.accounts.id.renderButton(container, {
          locale,
          size: "large",
          text: "continue_with",
          theme: "outline",
          type: "standard",
          width: 320,
        });
      },
      () => {
        if (active) {
          setLoadFailed(true);
        }
      },
    );
    return () => {
      active = false;
    };
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={renderGoogleButton} className="flex min-h-10 justify-center" />
      {loadFailed && <p className="m-0 text-caption text-danger">{t("auth.google.loadFailed")}</p>}
      {loginWithGoogle.isError && (
        <p className="m-0 text-caption text-danger">{loginWithGoogle.error.message}</p>
      )}
    </div>
  );
};
