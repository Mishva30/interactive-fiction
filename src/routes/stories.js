import { Router } from 'express';
import { prisma } from '../db.js';
import { validateStoryForPublish } from '../services/publish.js';

const router = Router();
const MAX_PER_PAGE = 50;

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// GET /api/stories?published=true|false&q=text&page=1&perPage=20
router.get('/', async (req, res) => {
  const where = {};

  if (req.query.published !== undefined && req.query.published !== '') {
    if (req.query.published === 'true') {
      where.published = true;
    } else if (req.query.published === 'false') {
      where.published = false;
    } else {
      return res.status(400).json({ error: 'published must be true or false' });
    }
  }

  if (typeof req.query.q === 'string' && req.query.q.trim() !== '') {
    const q = req.query.q.trim();
    where.OR = [
      { title: { contains: q } },
      { summary: { contains: q } },
    ];
  }

  const page = req.query.page !== undefined ? Number(req.query.page) : 1;
  if (!Number.isInteger(page) || page < 1) {
    return res.status(400).json({ error: 'page must be a positive integer' });
  }

  const rawPerPage = req.query.perPage !== undefined ? Number(req.query.perPage) : 20;
  if (!Number.isInteger(rawPerPage) || rawPerPage < 1) {
    return res.status(400).json({ error: 'perPage must be a positive integer' });
  }
  const perPage = Math.min(rawPerPage, MAX_PER_PAGE);

  const stories = await prisma.story.findMany({
    where,
    orderBy: { id: 'desc' },
    skip: (page - 1) * perPage,
    take: perPage,
    include: {
      _count: { select: { scenes: true } },
    },
  });

  res.json(stories);
});

// POST /api/stories
router.post('/', async (req, res) => {
  const { title, summary } = req.body ?? {};

  if (typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'title is required' });
  }
  if (summary !== undefined && typeof summary !== 'string') {
    return res.status(400).json({ error: 'summary must be a string' });
  }

  const story = await prisma.story.create({
    data: {
      title: title.trim(),
      summary: (summary ?? '').trim(),
    },
  });

  res.status(201).json(story);
});

// GET /api/stories/:id (with its scenes)
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid story id' });

  const story = await prisma.story.findUnique({
    where: { id },
    include: {
      scenes: {
        orderBy: { id: 'asc' },
        include: { choicesOut: true },
      },
    },
  });

  if (!story) return res.status(404).json({ error: 'story not found' });
  res.json(story);
});

// PATCH /api/stories/:id (title, summary, startSceneId)
router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid story id' });

  const existing = await prisma.story.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'story not found' });

  const { title, summary, startSceneId } = req.body ?? {};
  const data = {};

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'title must be a non-empty string' });
    }
    data.title = title.trim();
  }

  if (summary !== undefined) {
    if (typeof summary !== 'string') {
      return res.status(400).json({ error: 'summary must be a string' });
    }
    data.summary = summary.trim();
  }

  if (startSceneId !== undefined) {
    if (startSceneId === null) {
      data.startSceneId = null;
    } else {
      const startId = parseId(startSceneId);
      if (!startId) {
        return res.status(400).json({ error: 'invalid startSceneId' });
      }
      const scene = await prisma.scene.findUnique({ where: { id: startId } });
      if (!scene || scene.storyId !== id) {
        return res.status(400).json({ error: 'start scene must belong to this story' });
      }
      data.startSceneId = startId;
    }
  }

  const updated = await prisma.story.update({
    where: { id },
    data,
  });

  res.json(updated);
});

// DELETE /api/stories/:id
router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid story id' });

  const existing = await prisma.story.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'story not found' });

  // Delete choices first so Choice.toScene (onDelete: Restrict) does not block deleting the story
  await prisma.$transaction([
    prisma.choice.deleteMany({ where: { fromScene: { storyId: id } } }),
    prisma.story.delete({ where: { id } }),
  ]);

  res.status(204).end();
});

// GET /api/stories/:id/scenes
router.get('/:id/scenes', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid story id' });

  const story = await prisma.story.findUnique({ where: { id } });
  if (!story) return res.status(404).json({ error: 'story not found' });

  const scenes = await prisma.scene.findMany({
    where: { storyId: id },
    orderBy: { id: 'asc' },
    include: { choicesOut: true },
  });

  res.json(scenes);
});

// POST /api/stories/:id/scenes
router.post('/:id/scenes', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid story id' });

  const story = await prisma.story.findUnique({ where: { id } });
  if (!story) return res.status(404).json({ error: 'story not found' });

  const { title, body, isEnding } = req.body ?? {};
  if (typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'title is required' });
  }
  if (body !== undefined && typeof body !== 'string') {
    return res.status(400).json({ error: 'body must be a string' });
  }
  if (isEnding !== undefined && typeof isEnding !== 'boolean') {
    return res.status(400).json({ error: 'isEnding must be a boolean' });
  }

  const scene = await prisma.scene.create({
    data: {
      storyId: id,
      title: title.trim(),
      body: body ?? '',
      isEnding: isEnding ?? false,
    },
  });

  res.status(201).json(scene);
});

// POST /api/stories/:id/publish (Rule 3: graph validation)
router.post('/:id/publish', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'invalid story id' });

  const story = await prisma.story.findUnique({
    where: { id },
    include: {
      scenes: {
        orderBy: { id: 'asc' },
        include: { choicesOut: true },
      },
    },
  });

  if (!story) return res.status(404).json({ error: 'story not found' });

  const result = validateStoryForPublish(story);
  if (!result.ok) {
    return res.status(409).json({
      error: 'this story cannot be published',
      details: result.details,
    });
  }

  const published = await prisma.story.update({
    where: { id },
    data: { published: true },
  });

  res.json(published);
});

export default router;
