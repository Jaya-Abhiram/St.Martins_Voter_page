import { Router } from "express";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { env } from "../config/env";
import { signPrincipalToken } from "../lib/jwt";
import { loginSchema } from "../../shared/contracts";
import { AppError } from "../lib/errors";
import { requirePrincipal, PrincipalRequest } from "../middleware/auth";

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

authRouter.post("/change-password", requirePrincipal, async (req: PrincipalRequest, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body as { oldPassword?: string; newPassword?: string };

    if (!oldPassword || !newPassword) {
      throw new AppError(400, "Both oldPassword and newPassword are required");
    }

    if (newPassword.length < 6) {
      throw new AppError(400, "New password must be at least 6 characters");
    }

    const matches = env.PRINCIPAL_PASSWORD
      ? oldPassword === env.PRINCIPAL_PASSWORD
      : env.PRINCIPAL_PASSWORD_HASH
        ? await bcrypt.compare(oldPassword, env.PRINCIPAL_PASSWORD_HASH)
        : false;

    if (!matches) {
      throw new AppError(401, "Old password is incorrect");
    }

    const hash = await bcrypt.hash(newPassword, 12);

    const envPath = path.resolve(process.cwd(), ".env");
    const raw = fs.readFileSync(envPath, "utf-8");
    const lines = raw.split("\n");

    const newLines = lines.map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("PRINCIPAL_PASSWORD=")) {
        return `PRINCIPAL_PASSWORD=${newPassword}`;
      }
      if (trimmed.startsWith("PRINCIPAL_PASSWORD_HASH=")) {
        return `PRINCIPAL_PASSWORD_HASH=${hash}`;
      }
      for (const prefix of ["PRINCIPAL_PASSWORD=", "PRINCIPAL_PASSWORD_HASH="]) {
        if (trimmed.startsWith(prefix)) {
          return trimmed.startsWith("PRINCIPAL_PASSWORD=")
            ? `PRINCIPAL_PASSWORD=${newPassword}`
            : `PRINCIPAL_PASSWORD_HASH=${hash}`;
        }
      }
      return line;
    });

    const hasPasswordLine = lines.some((l) => l.trim().startsWith("PRINCIPAL_PASSWORD="));
    const hasHashLine = lines.some((l) => l.trim().startsWith("PRINCIPAL_PASSWORD_HASH="));

    if (!hasPasswordLine && !hasHashLine) {
      newLines.push(`PRINCIPAL_PASSWORD=${newPassword}`);
      newLines.push(`PRINCIPAL_PASSWORD_HASH=${hash}`);
    } else if (hasPasswordLine && !hasHashLine) {
      const idx = newLines.findIndex((l) => l.trim().startsWith("PRINCIPAL_PASSWORD="));
      newLines.splice(idx + 1, 0, `PRINCIPAL_PASSWORD_HASH=${hash}`);
    }

    fs.writeFileSync(envPath, newLines.join("\n"), "utf-8");

    process.env.PRINCIPAL_PASSWORD = newPassword;
    process.env.PRINCIPAL_PASSWORD_HASH = hash;

    return res.json({ ok: true, message: "Password changed successfully" });
  } catch (error) {
    return next(error);
  }
});
