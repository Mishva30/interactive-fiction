import { apiFetch } from './api.js';

const params = new URLSearchParams(window.location.search);
const storyId = Number(params.get('id'));

const statusEl = document.querySelector('#status');
const editorContent = document.querySelector('#editor-content');
const scenesSection = document.querySelector('#scenes-section');
const publishedBadge = document.querySelector('#published-badge');
const publishBtn = document.querySelector('#publish-btn');
const publishErrors = document.querySelector('#publish-errors');

const storyForm = document.querySelector('#story-form');
const storyTitleInput = document.querySelector('#story-title');
const storySummaryInput = document.querySelector('#story-summary');
const startSceneSelect = document.querySelector('#start-scene');
const saveStoryBtn = document.querySelector('#save-story-btn');

const sceneList = document.querySelector('#scene-list');
const createSceneForm = document.querySelector('#create-scene-form');
const createSceneBtn = document.querySelector('#create-scene-btn');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

function clearPublishErrors() {
  publishErrors.hidden = true;
  publishErrors.replaceChildren();
}

function showPublishErrors(message, details) {
  publishErrors.replaceChildren();

  const heading = document.createElement('strong');
  heading.textContent = message;
  publishErrors.append(heading);

  if (details?.missingStart) {
    const p = document.createElement('p');
    p.textContent = 'Start scene is not set.';
    publishErrors.append(p);
  }

  if (details?.unreachable?.length > 0) {
    const p = document.createElement('p');
    p.textContent = 'Unreachable scenes:';
    const ul = document.createElement('ul');
    for (const s of details.unreachable) {
      const li = document.createElement('li');
      li.textContent = `${s.title} (#${s.id})`;
      ul.append(li);
    }
    publishErrors.append(p, ul);
  }

  if (details?.deadEnds?.length > 0) {
    const p = document.createElement('p');
    p.textContent = 'Dead-end scenes (no choices and not marked as ending):';
    const ul = document.createElement('ul');
    for (const s of details.deadEnds) {
      const li = document.createElement('li');
      li.textContent = `${s.title} (#${s.id})`;
      ul.append(li);
    }
    publishErrors.append(p, ul);
  }

  publishErrors.hidden = false;
}

function renderStory(story) {
  editorContent.hidden = false;
  scenesSection.hidden = false;

  publishedBadge.textContent = story.published ? 'Published' : 'Draft';
  publishedBadge.className = story.published ? 'badge published' : 'badge';

  storyTitleInput.value = story.title;
  storySummaryInput.value = story.summary;

  startSceneSelect.replaceChildren();
  const noneOption = document.createElement('option');
  noneOption.value = '';
  noneOption.textContent = '(No start scene)';
  startSceneSelect.append(noneOption);

  for (const scene of story.scenes) {
    const option = document.createElement('option');
    option.value = String(scene.id);
    option.textContent = `${scene.title} (#${scene.id})`;
    if (story.startSceneId === scene.id) {
      option.selected = true;
    }
    startSceneSelect.append(option);
  }

  sceneList.replaceChildren();
  if (story.scenes.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'muted';
    empty.textContent = 'No scenes yet. Add your first scene below.';
    sceneList.append(empty);
    return;
  }

  for (const scene of story.scenes) {
    const li = document.createElement('li');
    li.className = 'card';
    li.dataset.id = String(scene.id);

    const header = document.createElement('div');
    header.className = 'card-header';

    const title = document.createElement('strong');
    title.textContent = `${scene.title} (#${scene.id})`;

    const tags = [];
    if (story.startSceneId === scene.id) tags.push('Start');
    if (scene.isEnding) tags.push('Ending');
    tags.push(`${scene.choicesOut.length} choice(s)`);

    const info = document.createElement('span');
    info.className = 'muted';
    info.textContent = tags.join(' | ');

    header.append(title, info);

    const actions = document.createElement('div');
    actions.className = 'row';

    const editLink = document.createElement('a');
    editLink.href = `./scene.html?id=${scene.id}`;
    editLink.textContent = 'Edit Scene';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-scene-btn';
    deleteBtn.textContent = 'Delete';

    actions.append(editLink, deleteBtn);
    li.append(header, actions);
    sceneList.append(li);
  }
}

async function loadStory() {
  if (!Number.isInteger(storyId) || storyId <= 0) {
    setStatus('Missing or invalid story id in URL.', true);
    return;
  }

  setStatus('Loading story...');
  try {
    const story = await apiFetch(`/api/stories/${storyId}`);
    renderStory(story);
    setStatus('');
  } catch (err) {
    setStatus(`Could not load story: ${err.message}`, true);
  }
}

storyForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  saveStoryBtn.disabled = true;
  clearPublishErrors();
  setStatus('Saving story...');

  const startValue = startSceneSelect.value;
  const body = {
    title: storyTitleInput.value,
    summary: storySummaryInput.value,
    startSceneId: startValue === '' ? null : Number(startValue),
  };

  try {
    await apiFetch(`/api/stories/${storyId}`, {
      method: 'PATCH',
      body,
    });
    await loadStory();
    setStatus('Story saved.');
  } catch (err) {
    setStatus(`Could not save story: ${err.message}`, true);
  } finally {
    saveStoryBtn.disabled = false;
  }
});

publishBtn.addEventListener('click', async () => {
  publishBtn.disabled = true;
  clearPublishErrors();
  setStatus('Checking story graph...');

  try {
    await apiFetch(`/api/stories/${storyId}/publish`, { method: 'POST' });
    await loadStory();
    setStatus('Story published.');
  } catch (err) {
    if (err.status === 409 && err.details) {
      showPublishErrors(err.message, err.details);
      setStatus('Publication refused. Fix the issues listed below.', true);
    } else {
      setStatus(`Could not publish: ${err.message}`, true);
    }
  } finally {
    publishBtn.disabled = false;
  }
});

createSceneForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  createSceneBtn.disabled = true;
  setStatus('Adding scene...');

  const title = document.querySelector('#scene-title').value;
  const body = document.querySelector('#scene-body').value;
  const isEnding = document.querySelector('#scene-ending').checked;

  try {
    await apiFetch(`/api/stories/${storyId}/scenes`, {
      method: 'POST',
      body: { title, body, isEnding },
    });
    createSceneForm.reset();
    await loadStory();
    setStatus('Scene added.');
  } catch (err) {
    setStatus(`Could not add scene: ${err.message}`, true);
  } finally {
    createSceneBtn.disabled = false;
  }
});

sceneList.addEventListener('click', async (event) => {
  const btn = event.target.closest('.delete-scene-btn');
  if (!btn) return;

  const card = btn.closest('.card');
  const sceneId = Number(card.dataset.id);

  btn.disabled = true;
  setStatus('Deleting scene...');

  try {
    await apiFetch(`/api/scenes/${sceneId}`, { method: 'DELETE' });
    await loadStory();
    setStatus('Scene deleted.');
  } catch (err) {
    setStatus(`Could not delete scene: ${err.message}`, true);
    btn.disabled = false;
  }
});

loadStory();
