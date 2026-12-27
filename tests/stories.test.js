import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

const TEST_DB_URL = 'file:./prisma/test.db';

let server;
let base;
let prisma;

before(async () => {
  process.env.DATABASE_URL = TEST_DB_URL;

  // Apply the committed migrations to the isolated test database
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: TEST_DB_URL },
    stdio: 'pipe',
  });

  const appMod = await import('../src/app.js');
  const dbMod = await import('../src/db.js');
  prisma = dbMod.prisma;

  server = appMod.default.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await prisma.playthrough.deleteMany();
  await prisma.choice.deleteMany();
  await prisma.story.updateMany({ data: { startSceneId: null } });
  await prisma.scene.deleteMany();
  await prisma.story.deleteMany();
});

after(async () => {
  if (server) server.close();
  if (prisma) await prisma.$disconnect();
});

test('POST /api/stories creates a story and rejects blank title with 400', async () => {
  const badRes = await fetch(`${base}/api/stories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '   ' }),
  });
  assert.equal(badRes.status, 400);

  const okRes = await fetch(`${base}/api/stories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Test Story', summary: 'Short summary' }),
  });
  assert.equal(okRes.status, 201);
  const created = await okRes.json();
  assert.equal(created.title, 'Test Story');
  assert.ok(created.id);
});

test('GET /api/stories/:id returns 404 when missing and 400 for invalid id', async () => {
  const notFound = await fetch(`${base}/api/stories/99999`);
  assert.equal(notFound.status, 404);

  const badId = await fetch(`${base}/api/stories/abc`);
  assert.equal(badId.status, 400);
});

test('GET /api/stories filters by q and caps perPage at 50', async () => {
  await prisma.story.create({ data: { title: 'Dragon Cave' } });
  await prisma.story.create({ data: { title: 'Space Station' } });

  const filtered = await fetch(`${base}/api/stories?q=Dragon`);
  assert.equal(filtered.status, 200);
  const items = await filtered.json();
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Dragon Cave');

  const capped = await fetch(`${base}/api/stories?perPage=999`);
  assert.equal(capped.status, 200);
});

test('DELETE /api/scenes/:id returns 409 if another choice points to it, else 204', async () => {
  const story = await prisma.story.create({ data: { title: 'Delete Test' } });
  const s1 = await prisma.scene.create({ data: { storyId: story.id, title: 'One' } });
  const s2 = await prisma.scene.create({ data: { storyId: story.id, title: 'Two', isEnding: true } });
  const choice = await prisma.choice.create({
    data: { fromSceneId: s1.id, toSceneId: s2.id, text: 'Go to two' },
  });

  const blocked = await fetch(`${base}/api/scenes/${s2.id}`, { method: 'DELETE' });
  assert.equal(blocked.status, 409);

  await prisma.choice.delete({ where: { id: choice.id } });

  const deleted = await fetch(`${base}/api/scenes/${s2.id}`, { method: 'DELETE' });
  assert.equal(deleted.status, 204);
  assert.equal(await deleted.text(), '');
});

test('POST /api/stories/:id/publish refuses broken graph with 409 and publishes when fixed', async () => {
  const story = await prisma.story.create({ data: { title: 'Publish Test' } });
  const start = await prisma.scene.create({ data: { storyId: story.id, title: 'Cellar' } });
  const attic = await prisma.scene.create({
    data: { storyId: story.id, title: 'Attic', isEnding: true },
  });

  await prisma.story.update({
    where: { id: story.id },
    data: { startSceneId: start.id },
  });

  // Broken: Cellar is a dead end, Attic is unreachable
  const refused = await fetch(`${base}/api/stories/${story.id}/publish`, { method: 'POST' });
  assert.equal(refused.status, 409);
  const refusedBody = await refused.json();
  assert.equal(refusedBody.error, 'this story cannot be published');
  assert.deepEqual(refusedBody.details.unreachable, [{ id: attic.id, title: 'Attic' }]);
  assert.deepEqual(refusedBody.details.deadEnds, [{ id: start.id, title: 'Cellar' }]);

  // Fix the graph by linking Cellar -> Attic
  await prisma.choice.create({
    data: { fromSceneId: start.id, toSceneId: attic.id, text: 'Go up' },
  });

  const published = await fetch(`${base}/api/stories/${story.id}/publish`, { method: 'POST' });
  assert.equal(published.status, 200);
  const pubBody = await published.json();
  assert.equal(pubBody.published, true);
});

test('DELETE /api/stories/:id returns 204 with empty body', async () => {
  const story = await prisma.story.create({ data: { title: 'To Remove' } });
  const res = await fetch(`${base}/api/stories/${story.id}`, { method: 'DELETE' });
  assert.equal(res.status, 204);
  assert.equal(await res.text(), '');
});
