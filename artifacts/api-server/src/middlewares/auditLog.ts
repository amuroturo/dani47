import { type Request, type Response, type NextFunction } from "express";
import { db, auditLogsTable } from "@workspace/db";
import { getAuth } from "@clerk/express";

export function auditLog(action: string, resource: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuth(req);
      const userId = auth?.userId;

      // Log the action asynchronously (don't block the request)
      db.insert(auditLogsTable)
        .values({
          action,
          resource,
          resourceId: (typeof req.params.id === "string" ? req.params.id : null),
          details: JSON.stringify({
            method: req.method,
            path: req.path,
            query: req.query,
          }),
          ipAddress: req.ip ?? null,
          userAgent: req.headers["user-agent"] ?? null,
        })
        .catch(() => {
          // Silently fail audit logging to not block requests
        });
    } catch {
      // Silently fail
    }

    next();
  };
}
