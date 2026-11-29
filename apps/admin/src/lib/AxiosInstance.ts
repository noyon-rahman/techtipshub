import axios from "axios";
import { legacyBody } from "@/lib/api-contract";
import { notifyUnauthorized } from "@/lib/api";

/**
 * The client the screens ported from the site call through.
 *
 * Those screens were written against the site's axios instance, which answers
 * the older `{ success, data, meta, message }` body and rejects with the axios
 * error itself (the translated body on `response.data`). Keeping that contract
 * here lets the site's services and hooks run unchanged.
 *
 * The site sends admin calls through its own `/api/admin` handler to attach
 * the session; this app has no server, so the call goes straight to the API
 * with the session cookie (`withCredentials`).
 */
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

axiosInstance.interceptors.response.use(
  (response) => {
    response.data = legacyBody(response.data, true, undefined, response.status);
    return response;
  },
  (error) => {
    if (error?.response) {
      if (error.response.status === 401) notifyUnauthorized();

      error.response.data = legacyBody(
        error.response.data,
        false,
        error.response.statusText || "Something went wrong.",
        error.response.status,
      );
    }

    return Promise.reject(error);
  },
);

export default axiosInstance;
