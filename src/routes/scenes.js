import { Router } from 'express';
import { prisma } from '../db.js';

const router = Router();

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// GET /api/scenes/:id
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid scene id' });

  const scene = await prisma.scene.findUnique({
    where: { id },
    include: {
      story: { select: { id: true, title: true } },
      choicesOut: {
        orderBy: { id: 'asc' },
        include: {
          toScene: { select: { id: true, title: true } },
        },
      },
    },
  });

  if (!scene) return res.status(404).json({ error: 'scene not found' });
  res.json(scene);
});

// PATCH /api/scenes/:id
router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid scene id' });

  const existing = await prisma.scene.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'scene not found' });

  const { title, body, isEnding } = req.body ?? {};
  const data = {};

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'title must be a non-empty string' });
    }
    data.title = title.trim();
  }

  if (body !== undefined) {
    if (typeof body !== 'string') {
      return res.status(400).json({ error: 'body must be a string' });
    }
    data.body = body;
  }

  if (isEnding !== undefined) {
    if (typeof isEnding !== 'boolean') {
      return res.status(400).json({ error: 'isEnding must be a boolean' });
    }
    data.isEnding = isEnding;
  }

  const updated = await prisma.scene.update({
    where: { id },
    data,
  });

  res.json(updated);
});

// DELETE /api/scenes/:id
router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid scene id' });

  const scene = await prisma.scene.findUnique({
    where: { id },
    include: {
      _count: { select: { choicesIn: true } },
    },
  });

  if (!scene) return res.status(404).json({ error: 'scene not found' });

  // Deliberate refusal instead of a 500 from Choice.toScene onDelete: Restrict
  if (scene._count.choicesIn > 0) {
    return res.status(409).json({
      error: 'cannot delete scene while other choices point to it',
    });
  }

  await prisma.scene.delete({ where: { id } });
  res.status(204).end();
});

export default router;
