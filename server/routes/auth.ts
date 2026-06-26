import { Router } from "express";
import bcrypt from "bcryptjs";
import { env } from "../config/env";
import { signPrincipalToken } from "../lib/jwt";
import { loginSchema } from "../../shared/contracts";
import { AppError } from "../lib/errors";

export const authRouter = Router();

authRouter.post("/login", async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);

    if (data.username !== env.PRINCIPAL_USERNAME) {
      throw new AppError(401, "Invalid credentials");
    }

    const matches = env.PRINCIPAL_PASSWORD
      ? data.password === env.PRINCIPAL_PASSWORD
      : env.PRINCIPAL_PASSWORD_HASH
        ? await bcrypt.compare(data.password, env.PRINCIPAL_PASSWORD_HASH)
        : false;
    if (!matches) {
      throw new AppError(401, "Invalid credentials");
    }

    const token = signPrincipalToken({
      role: "principal",
      username: data.username
    });

    res.cookie("principal_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1000 * 60 * 60 * 12
    });

    return res.json({
      ok: true,
      username: data.username
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie("principal_token");
  return res.json({ ok: true });
});
