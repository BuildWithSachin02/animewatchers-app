import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { commentRateLimiter } from "../middleware/rateLimit";
import { HttpError } from "../middleware/error";
import { paginationQuerySchema } from "@animeflix/shared";
import { z } from "zod";

const router = Router();

const createCommentSchema = z.object({
  animeId: z.string().min(1),
  parentId: z.string().optional(),
  body: z.string().min(1).max(2000),
  isSpoiler: z.boolean().default(false),
});

const voteSchema = z.object({
  value: z.enum(["like", "dislike"]),
});

const userSelect = {
  select: { id: true, username: true, avatar: true },
};

router.get("/:animeId", validate(paginationQuerySchema, "query"), async (req, res) => {
  const animeId = req.params.animeId;
  const { page = 1, pageSize = 20 } = req.query as any;

  const where: Prisma.CommentWhereInput = {
    animeId,
    parentId: null,
    hidden: false,
  };

  const [total, items] = await Promise.all([
    prisma.comment.count({ where }),
    prisma.comment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: userSelect,
        replies: {
          where: { hidden: false },
          orderBy: { createdAt: "asc" },
          take: 3,
          include: { user: userSelect },
        },
        _count: { select: { replies: true } },
      },
    }),
  ]);

  res.json({
    success: true,
    data: items,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
});

router.post("/", authenticate, commentRateLimiter, validate(createCommentSchema), async (req, res) => {
  const { animeId, parentId, body, isSpoiler } = req.body;

  if (parentId) {
    const parent = await prisma.comment.findUnique({ where: { id: parentId } });
    if (!parent || parent.animeId !== animeId) {
      throw new HttpError(400, "Parent comment not found");
    }
    await prisma.comment.update({
      where: { id: parentId },
      data: { replyCount: { increment: 1 } },
    });
  }

  const comment = await prisma.comment.create({
    data: {
      animeId,
      userId: req.user!.id,
      parentId: parentId ?? null,
      body,
      isSpoiler,
    },
    include: { user: userSelect },
  });

  res.status(201).json({ success: true, data: comment });
});

router.post("/:commentId/vote", authenticate, validate(voteSchema), async (req, res) => {
  const { value } = req.body;
  const commentId = req.params.commentId;
  const sign = value === "like" ? 1 : -1;

  const existing = await prisma.commentLike.findUnique({
    where: { userId_commentId: { userId: req.user!.id, commentId } },
  });

  if (existing && existing.value === sign) {
    await prisma.commentLike.delete({ where: { userId_commentId: { userId: req.user!.id, commentId } } });
    await prisma.comment.update({
      where: { id: commentId },
      data:
        sign === 1
          ? { likes: { decrement: 1 } }
          : { dislikes: { decrement: 1 } },
    });
  } else if (existing) {
    await prisma.commentLike.update({
      where: { userId_commentId: { userId: req.user!.id, commentId } },
      data: { value: sign },
    });
    await prisma.comment.update({
      where: { id: commentId },
      data:
        sign === 1
          ? { likes: { increment: 1 }, dislikes: { decrement: 1 } }
          : { likes: { decrement: 1 }, dislikes: { increment: 1 } },
    });
  } else {
    await prisma.commentLike.create({ data: { userId: req.user!.id, commentId, value: sign } });
    await prisma.comment.update({
      where: { id: commentId },
      data: sign === 1 ? { likes: { increment: 1 } } : { dislikes: { increment: 1 } },
    });
  }

  const updated = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { likes: true, dislikes: true },
  });
  res.json({ success: true, data: updated });
});

export default router;
