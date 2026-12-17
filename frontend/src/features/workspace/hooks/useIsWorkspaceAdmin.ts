import { useQuery } from "@connectrpc/connect-query";

import { WorkspaceRole, WorkspaceService } from "#/gen/chat/v1/workspace_service_pb.ts";

export const isAdminRole = (role: WorkspaceRole | undefined) =>
  role === WorkspaceRole.OWNER || role === WorkspaceRole.ADMIN;

// GetWorkspace の role はリクエストしたユーザー自身のロール
export const useIsWorkspaceAdmin = (workspaceId: string) =>
  useQuery(
    WorkspaceService.method.getWorkspace,
    { workspaceId },
    { select: (res) => isAdminRole(res.workspace?.role) },
  ).data ?? false;
