import { queryOptions } from "@tanstack/react-query";
import { USER_ROLES, type IUser } from "@techtipshub/shared";
import { request } from "./api";

/**
 * The session, as the API answers it.
 *
 * Nothing here decodes a token or reads an expiry: the API is the only
 * authority on who is signed in, so the admin app asks it the same question
 * the public site asks. `null` means "no session", not "the call failed"; a
 * failed call throws, so an API that is down never reads as signed out.
 */
export const readSession = async (): Promise<IUser | null> => {
  const { data } = await request<{ signedIn: boolean; user?: IUser }>({
    url: "/auth/session",
    method: "GET",
  });

  return data.signedIn && data.user ? data.user : null;
};

// Cached so the shell gate doesn't hit the API on every navigation. A 401
// anywhere clears it (router.tsx); signing out clears the whole cache.
export const sessionKey = ["session"] as const;

export const sessionQueryOptions = () =>
  queryOptions({
    queryKey: sessionKey,
    queryFn: readSession,
    staleTime: 5 * 60_000,
  });

export const signIn = async (email: string, password: string) => {
  await request({
    url: "/auth/login",
    method: "POST",
    data: { email, password },
  });

  return readSession();
};

export const signOut = async () => {
  await request({ url: "/auth/logout", method: "POST" });
};

export const isAdmin = (user: IUser | null) => user?.role === USER_ROLES.ADMIN;

export const forgetPassword = async (email: string) => {
  await request({
    url: "/auth/forget-password",
    method: "POST",
    data: { email },
  });
};

export const resetPassword = async (token: string, newPassword: string) => {
  await request({
    url: "/auth/reset-password",
    method: "POST",
    data: { newPassword },
    headers: { "x-reset-token": token },
  });
};
