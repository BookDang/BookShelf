import { AsyncLocalStorage, AsyncResource } from "node:async_hooks";
import { randomUUID } from "node:crypto";

import { Logger } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

import { isRequestId, REQUEST_ID_HEADER } from "@bookshelf/shared";

// What every log line of a request carries (NFR-09-01). The authentication
// guard (Sprint 1) sets accountId once it knows who is calling.
export type RequestContext = {
  requestId: string;
  accountId?: number;
};

const storage = new AsyncLocalStorage<RequestContext>();
const logger = new Logger("Http");

export function getRequestContext(): RequestContext | undefined {
  return storage.getStore();
}

export function runWithRequestContext<T>(context: RequestContext, callback: () => T): T {
  return storage.run(context, callback);
}

// Gives each request an id, returns it in X-Request-Id (ADR-0003 section 2) and
// writes one log line when the response is sent. The id from the Next.js
// gateway is kept so both logs can be matched; anything but a UUID is replaced.
export function requestContextMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const incoming = request.get(REQUEST_ID_HEADER);
  const requestId = incoming && isRequestId(incoming) ? incoming : randomUUID();
  response.setHeader(REQUEST_ID_HEADER, requestId);
  const startedAt = performance.now();

  runWithRequestContext({ requestId }, () => {
    // Bound to this request's context: "finish" is emitted outside of it
    response.on(
      "finish",
      AsyncResource.bind(() => {
        // The path only: the query string could hold user input (NFR-09-02)
        logger.log({
          method: request.method,
          path: request.path,
          status: response.statusCode,
          durationMs: Math.round(performance.now() - startedAt),
        });
      }),
    );
    next();
  });
}
