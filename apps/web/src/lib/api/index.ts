// Client-safe exports. Server code imports serverHttp from "@/lib/api/http.server".
export { ApiError, type ApiErrorKind } from "./api-error";
export { browserHttp } from "./http.client";
export type { HttpClient, HttpRequest } from "./http-core";
