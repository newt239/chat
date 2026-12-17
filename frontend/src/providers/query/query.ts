import { isMessage } from "@bufbuild/protobuf";
import { QueryCache, QueryClient } from "@tanstack/react-query";

import { GetMeResponseSchema } from "#/gen/chat/v1/user_service_pb.ts";
import { storedPreferencesAtom } from "#/providers/store/preferences.ts";
import { store } from "#/providers/store/store.ts";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 10,
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 1000 * 60 * 5,
    },
  },
  queryCache: new QueryCache({
    // 次に開いたときもログイン前からこの設定で描画できるよう、端末に写しを残す
    onSuccess: (data) => {
      if (isMessage(data, GetMeResponseSchema) && data.user?.preferences) {
        store.set(storedPreferencesAtom, data.user.preferences);
      }
    },
  }),
});
