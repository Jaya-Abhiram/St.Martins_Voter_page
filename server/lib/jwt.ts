import jwt from "jsonwebtoken";
import { env } from "../config/env";

export type PrincipalJwtPayload = {
  role: "principal";
  username: string;
};

export type VerificationJwtPayload = {
  role: "voter";
  studentId: string;
  electionId: string;
};

export function signPrincipalToken(payload: PrincipalJwtPayload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "12h" });
}

export function verifyPrincipalToken(token: string) {
  return jwt.verify(token, env.JWT_SECRET) as PrincipalJwtPayload & jwt.JwtPayload;
}

export function signVerificationToken(payload: VerificationJwtPayload) {
  return jwt.sign(payload, env.ELECTION_VERIFICATION_SECRET, { expiresIn: "15m" });
}

export function verifyVerificationToken(token: string) {
  return jwt.verify(token, env.ELECTION_VERIFICATION_SECRET) as VerificationJwtPayload & jwt.JwtPayload;
}
