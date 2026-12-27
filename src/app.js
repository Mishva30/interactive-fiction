import express from 'express';
import storyRoutes from './routes/stories.js';
import sceneRoutes from './routes/scenes.js';

const app = express();

// 1. Read JSON sent by the browser (puts it in req.body)
app.use(express.json());

// 2. Serve the web pages from the "public" folder
app.use(express.static('public'));

// 3. API routes
app.use('/api/stories', storyRoutes);
app.use('/api/scenes', sceneRoutes);

// 4. Nothing matched -> 404
app.use((req, res) => {
  res.status(404).json({ error: 'not found' });
});

// 5. Error handler (4 arguments, keep "next" even if unused)
app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'already exists' });
  }
  if (err.code === 'P2003') {
    return res.status(400).json({ error: 'related record problem' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'not found' });
  }

  res.status(500).json({ error: 'internal server error' });
});

export default app;
