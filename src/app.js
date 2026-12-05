import express from 'express';

const app = express();

// 1. Read JSON sent by the browser (puts it in req.body)
app.use(express.json());

// 2. Serve the web pages from the "public" folder
app.use(express.static('public'));

// 3. Our first API route
app.get('/api/stories', (req, res) => {
  res.json([]);
});

// 4. Nothing matched → 404
app.use((req, res) => {
  res.status(404).json({ error: 'not found' });
});

// 5. Something crashed → 500 (error handlers have 4 arguments)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'internal server error' });
});

export default app;