import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCurrentUser } from "../api/usersApi";
import { clearToken, getToken, setToken, subscribeTokenChange } from "./tokenStore";
import { queryKeys } from "../constants/queryKeys";
import i18n from "../../i18n";

const AuthContext = createContext(null);

function createSession(token) {
  return {
    token,
    key: crypto.randomUUID(),
  };
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const [session, setSession] = useState(() => createSession(getToken()));

  const [accountDeleted, setAccountDeleted] = useState(false);
  const deletingAccount = useRef(false);

  const accessToken = session.token;
  const profileKey = queryKeys.profile(accessToken);

  const profileQuery = useQuery({
    queryKey: profileKey,
    queryFn: ({ signal }) => getCurrentUser({ signal }),
    enabled: Boolean(accessToken) && !accountDeleted,
    staleTime: 60_000,
    retry: false,
  });

  const unauthorized =
    profileQuery.error?.status === 401 || profileQuery.error?.status === 403;

  const user =
    accessToken && !unauthorized ? (profileQuery.data ?? null) : null;

  const isRestoring =
    Boolean(accessToken) && profileQuery.isPending && !accountDeleted;

  const restoreError =
    accessToken &&
    !accountDeleted &&
    !unauthorized &&
    profileQuery.isError &&
    !profileQuery.data
      ? i18n.t("auth.sessionCheckFailed")
      : "";

  const clearSession = useCallback(() => {
    clearToken();
    void queryClient.cancelQueries({ queryKey: queryKeys.profile() });
    queryClient.removeQueries({ queryKey: queryKeys.profile() });
    setAccountDeleted(false);
    setSession(createSession(null));
  }, [queryClient]);

  useEffect(() => {
    if (unauthorized) {
      clearSession();
    }
  }, [unauthorized, clearSession]);

  useEffect(() => {
    return subscribeTokenChange((nextToken) => {
      if (nextToken === null && deletingAccount.current) return;

      setSession((prev) => {
        if (prev.token === nextToken) return prev;

        if (nextToken && prev.token) {
          const cachedUser = queryClient.getQueryData(
            queryKeys.profile(prev.token),
          );
          if (cachedUser) {
            queryClient.setQueryData(queryKeys.profile(nextToken), cachedUser);
          }
        }

        return createSession(nextToken);
      });
    });
  }, [queryClient]);

  function signIn(token, userData) {
    const nextSession = createSession(token);

    void queryClient.cancelQueries({
      queryKey: queryKeys.profile(),
    });
    queryClient.removeQueries({
      queryKey: queryKeys.profile(),
    });

    setToken(token);
    queryClient.setQueryData(queryKeys.profile(token), userData);
    setAccountDeleted(false);
    setSession(nextSession);
  }

  async function updateUser(updatedUser) {
    await queryClient.cancelQueries({
      queryKey: profileKey,
      exact: true,
    });
    queryClient.setQueryData(profileKey, updatedUser);
  }

  async function markAccountDeleted() {
    // Clear the stored credentials now, but keep the confirmation dialog mounted.
    deletingAccount.current = true;
    clearToken();
    deletingAccount.current = false;
    setAccountDeleted(true);
    await queryClient.cancelQueries({
      queryKey: profileKey,
      exact: true,
    });
  }

  return (
    <AuthContext.Provider
      value={{
        accessToken,
        user,
        isRestoring,
        restoreError,
        signIn,
        clearSession,
        updateUser,
        markAccountDeleted,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === null) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
