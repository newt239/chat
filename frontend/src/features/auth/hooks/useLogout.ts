import { useMutation } from "@connectrpc/connect-query";

import { usePushNotifications } from "#/features/notification/hooks/usePushNotifications.ts";
import { AuthService } from "#/gen/chat/v1/auth_service_pb.ts";
import { signOut } from "#/lib/session.ts";

/** プッシュ通知の登録を外し、サーバー側のセッションを失効させてからローカルの認証情報を破棄する */
export const useLogout = () =>
  useMutation(AuthService.method.logout, {
    onMutate: usePushNotifications().disable,
    // 失効に失敗してもローカルからは必ずログアウトする
    onSettled: signOut,
  });
