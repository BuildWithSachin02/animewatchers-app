import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { prisma } from "./prisma";
import { createHash, randomBytes } from "crypto";

export interface AccessTokenPayload {
  sub: string;
  role: string;
  type: "access";
}

export function signAccessToken(user: { id: string; role: string }): string {
  const payload: AccessTokenPayload = { sub: user.id, role: user.role, type: "access" };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  } as SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    return decoded.type === "access" ? decoded : null;
  } catch {
    return null;
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueRefreshToken(userId: string, meta: { ip?: string; device?: string }): Promise<string> {
  const token = randomBytes(48).toString("base64url");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      ip: meta.ip,
      device: meta.device,
      expiresAt,
    },
  });
  return token;
}

export async function verifyRefreshToken(token: string): Promise<{ userId: string } | null> {
  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!record || record.revoked || record.expiresAt < new Date()) return null;
  return { userId: record.userId };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(token), revoked: false },
    data: { revoked: true },
  });
}
