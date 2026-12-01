import { createConnectQueryKey, useMutation } from "@connectrpc/connect-query";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { toast } from "#/components/ui/ToastRegion/toast.ts";
import { AdminService } from "#/gen/chat/v1/admin_service_pb.ts";
import { InvitationService } from "#/gen/chat/v1/invitation_service_pb.ts";
import { PermissionService } from "#/gen/chat/v1/permission_service_pb.ts";
import { WorkspaceService } from "#/gen/chat/v1/workspace_service_pb.ts";

// 操作は監査ログにも残り、招待で既存ユーザーはメンバーに加わるため、管理画面の問い合わせはまとめて取り直す
const affectedServices = [AdminService, InvitationService, PermissionService, WorkspaceService];

export const useAdminActions = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const options = {
    onError: (error: Error) => {
      toast(t("admin.members.actionFailed"), { description: error.message, tone: "danger" });
    },
    onSuccess: () =>
      Promise.all(
        affectedServices.map((schema) =>
          queryClient.invalidateQueries({
            queryKey: createConnectQueryKey({ cardinality: undefined, schema }),
          }),
        ),
      ),
  };

  return {
    // 失敗はフォームが招待専用の文言でトーストを出すため、共通の onError は付けない
    createInvitation: useMutation(InvitationService.method.createInvitation, {
      onSuccess: options.onSuccess,
    }),
    // 書き出しは監査ログに 1 行増えるだけなので、ほかの一覧は取り直さない
    exportAuditLogs: useMutation(AdminService.method.exportAuditLogs, {
      onError: options.onError,
      onSuccess: () =>
        queryClient.invalidateQueries({
          queryKey: createConnectQueryKey({
            cardinality: undefined,
            schema: AdminService.method.listAuditLogs,
          }),
        }),
    }),
    remove: useMutation(WorkspaceService.method.removeMember, options),
    resume: useMutation(AdminService.method.resumeMember, options),
    revokeInvitation: useMutation(InvitationService.method.revokeInvitation, options),
    suspend: useMutation(AdminService.method.suspendMember, options),
    updatePermission: useMutation(PermissionService.method.updatePermission, options),
    updateRole: useMutation(WorkspaceService.method.updateMemberRole, options),
    updateWorkspace: useMutation(WorkspaceService.method.updateWorkspace, options),
  };
};
