import { apiFetch } from './api.js';

const params = new URLSearchParams(window.location.search);
const sceneId = Number(params.get('id'));

const statusEl = document.querySelector('#status');
const backLink = document.querySelector('#back-link');
const storyHeading = document.querySelector('#story-heading');
const sceneSection = document.querySelector('#scene-section');
const choicesSection = document.querySelector('#choices-section');
const choiceList = document.querySelector('#choice-list');
const choicesNote = document.querySelector('#choices-note');

const sceneForm = document.querySelector('#scene-form');
const titleInput = document.querySelector('#scene-title');
const bodyInput = document.querySelector('#scene-body');
const endingInput = document.querySelector('#scene-ending');
const saveBtn = document.querySelector('#save-scene-btn');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

function renderChoicesReadOnly(choices) {
  choiceList.replaceChildren();

  if (choices.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'muted';
    empty.textContent = 'No choices leave this scene yet.';
    choiceList.append(empty);
    return;
  }

  for (const choice of choices) {
    const li = document.createElement('li');
    li.className = 'card';
    const targetTitle = choice.toScene?.title ?? `Scene #${choice.toSceneId}`;
    li.textContent = `"${choice.text}" -> ${targetTitle}`;
    choiceList.append(li);
  }
}

async function loadScene() {
  if (!Number.isInteger(sceneId) || sceneId <= 0) {
    setStatus('Missing or invalid scene id in URL.', true);
    return;
  }

  setStatus('Loading scene...');
  try {
    const scene = await apiFetch(`/api/scenes/${sceneId}`);
    const story = await apiFetch(`/api/stories/${scene.storyId}`);

    backLink.href = `./story.html?id=${scene.storyId}`;
    backLink.textContent = `Back to "${scene.story.title}"`;
    storyHeading.textContent = `Story: ${scene.story.title}`;

    titleInput.value = scene.title;
    bodyInput.value = scene.body;
    endingInput.checked = scene.isEnding;

    sceneSection.hidden = false;
    choicesSection.hidden = false;

    renderChoicesReadOnly(scene.choicesOut);
    setStatus('');

    // If Partner B adds public/js/choices.js, mount her choice editor automatically
    try {
      const mod = await import('./choices.js');
      if (typeof mod.initChoiceEditor === 'function') {
        mod.initChoiceEditor(choicesSection, {
          sceneId: scene.id,
          storyId: scene.storyId,
          scenes: story.scenes,
          choices: scene.choicesOut,
          onChanged: loadScene,
        });
      }
    } catch {
      choicesNote.textContent =
        'Choice creation/editing belongs to Partner B (not yet added).';
    }
  } catch (err) {
    setStatus(`Could not load scene: ${err.message}`, true);
  }
}

sceneForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  saveBtn.disabled = true;
  setStatus('Saving scene...');

  try {
    await apiFetch(`/api/scenes/${sceneId}`, {
      method: 'PATCH',
      body: {
        title: titleInput.value,
        body: bodyInput.value,
        isEnding: endingInput.checked,
      },
    });
    await loadScene();
    setStatus('Scene saved.');
  } catch (err) {
    setStatus(`Could not save scene: ${err.message}`, true);
  } finally {
    saveBtn.disabled = false;
  }
});

loadScene();
