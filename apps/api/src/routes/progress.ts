import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { z } from "zod";

const router = Router();

const progressSchema = z.object({
  animeId: z.string().min(1),
  episodeId: z.string().min(1),
  position: z.coerce.number().int().min(0).default(0),
  duration: z.coerce.number().int().min(0).default(0),
  completed: z.boolean().optional(),
});

router.post("/", authenticate, validate(progressSchema), async (req, res) => {
  const { animeId, episodeId, position, duration, completed } = req.body;

  const episode = await prisma.episode.findFirst({
    where: { id: episodeId, animeId, published: true },
  });
  if (!episode) {
    res.status(404).json({ success: false, error: "Episode not found" });
    return;
  }

  await prisma.watchHistory.upsert({
    where: {
      userId_episodeId: { userId: req.user!.id, episodeId },
    },
    create: {
      userId: req.user!.id,
      animeId,
      episodeId,
      position,
      duration,
      completed: completed ?? false,
    },
    update: {
      position,
      duration,
      completed: completed ?? false,
    },
  });

  res.json({ success: true });
});

export default router;
