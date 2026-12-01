import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { Button } from "#/components/ui/Button/Button.tsx";
import { LinkButton } from "#/components/ui/LinkButton/LinkButton.tsx";
import { useWorkspaceMutation, useWorkspaces } from "#/features/workspace/hooks/useWorkspace.ts";
import { WorkspaceService } from "#/gen/chat/v1/workspace_service_pb.ts";
import { useMe } from "#/hooks/useMe.ts";

type JoinAsMemberProps = {
  workspaceId: string;
};

// ログイン済みのユーザーが参加リンクを開いたときは、今のアカウントのまま参加する
export const JoinAsMember = ({ workspaceId }: JoinAsMemberProps) => {
  const { t } = useTranslation();
  const { data: user } = useMe();
  const navigate = useNavigate();
  const workspaces = useWorkspaces();
  const join = useWorkspaceMutation(WorkspaceService.method.joinPublicWorkspace);

  if (workspaces.isPending) {
    return null;
  }
  const joined = workspaces.data?.some((workspace) => workspace.id === workspaceId) === true;

  return (
    <>
      <p className="m-0 text-caption text-muted">
        {joined
          ? t("auth.join.alreadyJoined")
          : t("auth.join.loggedInLead", { name: user?.displayName ?? "" })}
      </p>
      {join.isError && <p className="m-0 text-caption text-danger">{join.error.message}</p>}
      {joined ? (
        <LinkButton to="/app/$workspaceId" params={{ workspaceId }}>
          {t("auth.join.open")}
        </LinkButton>
      ) : (
        <Button
          isPending={join.isPending}
          onPress={() => {
            join.mutate(
              { workspaceId },
              {
                onSuccess: () => {
                  void navigate({ params: { workspaceId }, to: "/app/$workspaceId" });
                },
              },
            );
          }}
        >
          {t("auth.join.submit")}
        </Button>
      )}
    </>
  );
};
