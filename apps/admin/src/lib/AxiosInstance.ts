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
 * This app has no server, so the call goes straight to the API with the
 * session cookie (`withCredentials`). `X-Client: admin` selects the admin
 * cookie pair, which is separate from the public site's.
 */
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: { "X-Client": "admin" },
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
