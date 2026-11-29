import axios, { type AxiosRequestConfig } from "axios";

/**
 * The one HTTP client for the admin app.
 *
 * The browser talks to the API directly, so every call carries the admin
 * session cookie. `withCredentials` is what makes the API's httpOnly cookie
 * travel with a cross-origin request; the API's CORS answer allows this origin
 * and credentials, or the cookie is dropped and every call looks signed out.
 *
 * `X-Client: admin` is what keeps this app's session apart from the public
 * site's. The API picks its admin cookie pair for a request that carries it,
 * so signing into the panel never signs the reader into the site.
 */

const baseURL = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(
    message: string,
    options: { code?: string; status?: number } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.code = options.code;
    this.status = options.status;
  }
}

const toApiError = (error: unknown): ApiError => {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as
      { error?: { message?: string; code?: string } } | undefined;

    return new ApiError(
      body?.error?.message ??
        (error.response
          ? "The API refused that request."
          : "The API could not be reached. Check the connection and try again."),
      { code: body?.error?.code, status: error.response?.status },
    );
  }

  return new ApiError(
    error instanceof Error ? error.message : "Something went wrong.",
  );
};

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { "Content-Type": "application/json", "X-Client": "admin" },
});

/**
 * Called when the API answers 401. The router registers it, so a lost session
 * lands on the sign-in page from anywhere instead of being handled per screen.
 */
let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

/** The same reaction, for the second client in `AxiosInstance.ts`. */
export const notifyUnauthorized = () => onUnauthorized?.();

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const failure = toApiError(error);
    if (failure.status === 401) onUnauthorized?.();
    return Promise.reject(failure);
  },
);

export interface ListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResult<T> {
  data: T;
  meta?: ListMeta;
}

/**
 * Unwrap the API's `{ data, meta? }` envelope once, here, so no screen has to
 * know the shape. A failed call throws `ApiError`, whose `message` is the
 * API's own sentence when it sent one.
 *
 * A body without a `data` key is refused rather than read as an empty result.
 * That happens when the base address points at something that is not the API
 * (a dev server's own index.html, a landing page), and reporting it as "no
 * rows" would send an admin looking for a problem in their data.
 */
export const request = async <T>(
  config: AxiosRequestConfig,
): Promise<ApiResult<T>> => {
  const response = await api.request<{ data?: T; meta?: ListMeta }>(config);

  if (!response.data || !("data" in response.data)) {
    throw new ApiError(
      "That address answered something this panel does not recognise. Check VITE_API_URL.",
      { status: response.status },
    );
  }

  return { data: response.data.data as T, meta: response.data.meta };
};

export const apiBaseUrl = baseURL;
