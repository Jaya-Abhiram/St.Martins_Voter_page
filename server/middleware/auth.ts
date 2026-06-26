import { NextFunction, Request, Response } from "express";
import { verifyPrincipalToken } from "../lib/jwt";
import { AppError } from "../lib/errors";

export type PrincipalRequest = Request & {
  principal?: {
    username: string;
  };
};

export function requirePrincipal(req: PrincipalRequest, _res: Response, next: NextFunction) {
  const token = req.cookies?.principal_token || req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    return next(new AppError(401, "Principal authentication required"));
  }

  try {
    const payload = verifyPrincipalToken(token);
    if (payload.role !== "principal") {
      return next(new AppError(401, "Invalid principal token"));
    }

    req.principal = {
      username: payload.username
    };
    return next();
  } catch {
    return next(new AppError(401, "Invalid or expired principal token"));
  }
}
