import { ConsoleLogger, type LogLevel } from "@nestjs/common";

import { getRequestContext } from "@/common/logging/request-context.middleware.js";

// Masked wherever they appear in a logged object, in case one is logged by
// mistake (NFR-09-02)
const REDACTED_KEYS = ["password", "passwordHash", "token", "tokenHash", "cookie", "authorization"];

type JsonLogOptions = {
  context: string;
  logLevel: LogLevel;
  writeStreamType?: "stdout" | "stderr";
  errorStack?: unknown;
  params?: Record<string, unknown>;
  error?: Error;
};

// One JSON object per line on stdout (overview sections 5.4 and 12), with the
// request id and, once signed in, the account of the request (NFR-09-01)
export class AppLogger extends ConsoleLogger {
  constructor() {
    super({ json: true, redact: REDACTED_KEYS });
  }

  protected override getJsonLogObject(message: unknown, options: JsonLogOptions) {
    const logObject = super.getJsonLogObject(message, options);
    const context = getRequestContext();
    if (context) {
      logObject.requestId = context.requestId;
      if (context.accountId !== undefined) logObject.accountId = context.accountId;
    }
    return logObject;
  }
}
