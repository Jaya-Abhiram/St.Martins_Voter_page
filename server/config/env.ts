import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  JWT_SECRET: z.string().min(20),
  PRINCIPAL_USERNAME: z.string().min(2),
  PRINCIPAL_PASSWORD: z.string().min(6).optional(),
  PRINCIPAL_PASSWORD_HASH: z.string().min(20).optional(),
  ELECTION_VERIFICATION_SECRET: z.string().min(20)
}).refine((env) => Boolean(env.PRINCIPAL_PASSWORD || env.PRINCIPAL_PASSWORD_HASH), {
  message: "Set either PRINCIPAL_PASSWORD or PRINCIPAL_PASSWORD_HASH"
});

export const env = envSchema.parse(process.env);
