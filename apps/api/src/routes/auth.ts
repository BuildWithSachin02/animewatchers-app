import { Router } from "express";
import { prisma } from "../lib/prisma";
import { hashPassword, verifyPassword } from "../lib/password";
import {
  issueRefreshToken,
  revokeRefreshToken,
  signAccessToken,
  verifyRefreshToken,
} from "../lib/jwt";
import { validate } from "../middleware/validate";
import { authRateLimiter } from "../middleware/rateLimit";
import { authenticate } from "../middleware/auth";
import {
  loginSchema,
  registerSchema,
  refreshTokenSchema,
} from "@animeflix/shared";
import { HttpError } from "../middleware/error";

const router = Router();

function getClientMeta(req: { ip?: string; headers: Record<string, string | string[] | undefined> }) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = Array.isArray(forwarded) ? forwarded[0] : forwarded ?? req.ip;
  const ua = req.headers["user-agent"];
  return { ip, device: typeof ua === "string" ? ua.slice(0, 200) : undefined };
}

router.post(
  "/register",
  authRateLimiter,
  validate(registerSchema),
  async (req, res) => {
    const { email, username, password } = req.body;
    const exists = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { id: true, email: true, username: true },
    });
    if (exists) {
      const field = exists.email === email ? "email" : "username";
      throw new HttpError(409, `${field} already in use`);
    }

    const user = await prisma.user.create({
      data: {
        email,
        username,
        passwordHash: await hashPassword(password),
        provider: "local",
      },
    });

    const meta = getClientMeta(req);
    await prisma.loginLog.create({
      data: { userId: user.id, provider: "local", ...meta, success: true },
    });

    const accessToken = signAccessToken(user);
    const refreshToken = await issueRefreshToken(user.id, meta);

    res.status(201).json({
      success: true,
      data: {
        user: publicUser(user),
        tokens: { accessToken, refreshToken },
      },
    });
  }
);

router.post(
  "/login",
  authRateLimiter,
  validate(loginSchema),
  async (req, res) => {
    const { identifier, password } = req.body;
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    const meta = getClientMeta(req);

    if (!user || !user.passwordHash || !(await verifyPassword(user.passwordHash, password))) {
      if (user) {
        await prisma.loginLog.create({
          data: { userId: user.id, provider: "local", ...meta, success: false },
        });
      }
      throw new HttpError(401, "Invalid email/username or password");
    }

    if (user.isBlocked) {
      throw new HttpError(403, "Account is blocked. Contact support.");
    }

    await prisma.loginLog.create({
      data: { userId: user.id, provider: "local", ...meta, success: true },
    });

    const accessToken = signAccessToken(user);
    const refreshToken = await issueRefreshToken(user.id, meta);

    res.json({
      success: true,
      data: {
        user: publicUser(user),
        tokens: { accessToken, refreshToken },
      },
    });
  }
);

router.post("/refresh", validate(refreshTokenSchema), async (req, res) => {
  const { refreshToken } = req.body;
  const valid = await verifyRefreshToken(refreshToken);
  if (!valid) throw new HttpError(401, "Invalid refresh token");

  const user = await prisma.user.findUnique({
    where: { id: valid.userId },
    select: { id: true, role: true, isBlocked: true },
  });
  if (!user || user.isBlocked) throw new HttpError(401, "Account unavailable");

  res.json({
    success: true,
    data: {
      accessToken: signAccessToken(user),
      refreshToken,
    },
  });
});

router.post("/logout", validate(refreshTokenSchema), async (req, res) => {
  await revokeRefreshToken(req.body.refreshToken);
  res.json({ success: true });
});

router.get("/me", authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
  });
  if (!user) throw new HttpError(404, "User not found");
  res.json({ success: true, data: { user: publicUser(user) } });
});

export function publicUser(user: {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
  bio: string | null;
  role: string;
  emailVerified: boolean;
  createdAt: Date;
}) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    role: user.role,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

export default router;
