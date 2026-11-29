import axios from "axios";

/**
 * What to say when a write fails.
 *
 * The axios instance rejects a failed request with the API's translated body
 * on `response.data` (`{ success: false, message }`), not with its own
 * `message`, which Axios leaves as "Request failed with status code 400". So a
 * hook reports `error.message` and tells the reader nothing useful: it is the
 * API's `message` that was written for them, and that is what this reads.
 *
 * A network failure has no response at all, so it answers `undefined` and the
 * caller's own fallback copy is used.
 */
export const messageOf = (error: unknown): string | undefined => {
  if (!error || typeof error !== "object") return undefined;

  const body = (error as { response?: { data?: unknown } }).response?.data;
  if (body && typeof body === "object") {
    const message = (body as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }

  return undefined;
};

/** Reads the API's own message from a raw response body. */
const messageFromBody = (body: unknown): string | undefined => {
  const payload = body as
    | { message?: unknown; errorSources?: { message?: unknown }[] }
    | undefined;

  const first = payload?.errorSources?.[0]?.message;
  if (typeof first === "string" && first) return first;
  if (typeof payload?.message === "string" && payload.message) {
    return payload.message;
  }

  return undefined;
};

/**
 * Re-throws a request failure as an `Error` carrying the API's message.
 *
 * The error body is kept on `.body`, and the status on `.status`, so a caller
 * can tell a missing row from a request that never arrived.
 */
export const toServiceError = (error: unknown, fallback: string): Error => {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return new Error(
        error.code === "ECONNABORTED"
          ? "The request took too long. Try again."
          : "The server could not be reached.",
      );
    }

    const wrapped = new Error(messageFromBody(error.response.data) ?? fallback);
    (wrapped as Error & { body?: unknown; status?: number }).body =
      error.response.data;
    (wrapped as Error & { body?: unknown; status?: number }).status =
      error.response.status;
    return wrapped;
  }

  return error instanceof Error ? error : new Error(fallback);
};
