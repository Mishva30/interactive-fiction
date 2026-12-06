import express from 'express';
import { prisma } from './db.js';

const app = express();

// 1. Read JSON sent by the browser (puts it in req.body)
app.use(express.json());

// 2. Serve the web pages from the "public" folder
app.use(express.static('public'));

// 3. Our first API route: now reads the REAL database
app.get('/api/stories', async (req, res) => {
  const stories = await prisma.story.findMany();
  res.json(stories);
});

// 4. Nothing matched → 404
app.use((req, res) => {
  res.status(404).json({ error: 'not found' });
});

// 5. Something crashed → turn it into the right status code
//    (error handlers have 4 arguments, keep "next" even if unused)
app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 'P2002') {   // a @unique value already exists
    return res.status(409).json({ error: 'already exists' });
  }
  if (err.code === 'P2003') {   // points to a row that doesn't exist / is still referenced
    return res.status(400).json({ error: 'related record problem' });
  }
  if (err.code === 'P2025') {   // the row to update/delete was not found
    return res.status(404).json({ error: 'not found' });
  }

  res.status(500).json({ error: 'internal server error' });
});

export default app;