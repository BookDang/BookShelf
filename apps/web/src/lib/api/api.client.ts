import { type ApiRequest, requestApi } from "./request-api";
import { buildSignInPath } from "./sign-in-redirect";

// For hooks and api/*.client.ts of each feature: relative /api/... paths, the
// browser sends the session cookie itself (overview 6.5).
export function requestApiInBrowser<T>(request: ApiRequest<T>): Promise<T> {
  return requestApi(request, {
    baseUrl: "",
    onUnauthenticated: () => {
      window.location.assign(buildSignInPath(window.location.pathname + window.location.search));
      // Stop the caller; the page is being replaced
      throw new Error("Redirecting to the sign-in page");
    },
  });
}
