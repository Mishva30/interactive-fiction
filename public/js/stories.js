import { apiFetch } from './api.js';

const statusEl = document.querySelector('#status');
const listEl = document.querySelector('#story-list');
const createForm = document.querySelector('#create-story-form');
const createBtn = document.querySelector('#create-btn');
const filterForm = document.querySelector('#filter-form');
const searchInput = document.querySelector('#search-input');
const publishedFilter = document.querySelector('#published-filter');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

function renderStories(stories) {
  listEl.replaceChildren();

  if (stories.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'muted';
    empty.textContent = 'No stories found.';
    listEl.append(empty);
    return;
  }

  for (const story of stories) {
    const li = document.createElement('li');
    li.className = 'card';
    li.dataset.id = String(story.id);

    const header = document.createElement('div');
    header.className = 'card-header';

    const title = document.createElement('strong');
    title.textContent = story.title;

    const badge = document.createElement('span');
    badge.className = story.published ? 'badge published' : 'badge';
    badge.textContent = story.published ? 'Published' : 'Draft';

    header.append(title, badge);

    const summary = document.createElement('p');
    summary.textContent = story.summary || 'No summary.';

    const meta = document.createElement('p');
    meta.className = 'muted';
    const sceneCount = story._count?.scenes ?? 0;
    meta.textContent = `${sceneCount} scene(s)`;

    const actions = document.createElement('div');
    actions.className = 'row';

    const editLink = document.createElement('a');
    editLink.href = `./story.html?id=${story.id}`;
    editLink.textContent = 'Edit';

    const playLink = document.createElement('a');
    playLink.href = `./play.html?storyId=${story.id}`;
    playLink.textContent = 'Play';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';

    actions.append(editLink, playLink, deleteBtn);
    li.append(header, summary, meta, actions);
    listEl.append(li);
  }
}

async function loadStories() {
  setStatus('Loading stories...');
  const params = new URLSearchParams();

  const q = searchInput.value.trim();
  if (q) params.set('q', q);

  const pub = publishedFilter.value;
  if (pub) params.set('published', pub);

  const query = params.toString();
  const url = query ? `/api/stories?${query}` : '/api/stories';

  try {
    const stories = await apiFetch(url);
    renderStories(stories);
    setStatus(`${stories.length} story(ies) loaded.`);
  } catch (err) {
    listEl.replaceChildren();
    setStatus(`Could not load stories: ${err.message}`, true);
  }
}

createForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  createBtn.disabled = true;
  setStatus('Creating story...');

  const title = document.querySelector('#story-title').value;
  const summary = document.querySelector('#story-summary').value;

  try {
    await apiFetch('/api/stories', {
      method: 'POST',
      body: { title, summary },
    });
    createForm.reset();
    await loadStories();
  } catch (err) {
    setStatus(`Could not create story: ${err.message}`, true);
  } finally {
    createBtn.disabled = false;
  }
});

filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadStories();
});

listEl.addEventListener('click', async (event) => {
  const btn = event.target.closest('.delete-btn');
  if (!btn) return;

  const card = btn.closest('.card');
  const id = Number(card.dataset.id);

  btn.disabled = true;
  setStatus('Deleting story...');

  try {
    await apiFetch(`/api/stories/${id}`, { method: 'DELETE' });
    await loadStories();
  } catch (err) {
    setStatus(`Could not delete story: ${err.message}`, true);
    btn.disabled = false;
  }
});

loadStories();
