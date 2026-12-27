export function validateStoryForPublish(story) {
  const scenes = story.scenes ?? [];
  const sceneById = new Map(scenes.map((s) => [s.id, s]));

  const missingStart =
    story.startSceneId == null || !sceneById.has(story.startSceneId);

  // BFS from startSceneId to find every reachable scene
  const visited = new Set();
  if (!missingStart) {
    const queue = [story.startSceneId];
    visited.add(story.startSceneId);

    while (queue.length > 0) {
      const currentId = queue.shift();
      const currentScene = sceneById.get(currentId);
      const choices = currentScene.choicesOut ?? [];

      for (const choice of choices) {
        if (sceneById.has(choice.toSceneId) && !visited.has(choice.toSceneId)) {
          visited.add(choice.toSceneId);
          queue.push(choice.toSceneId);
        }
      }
    }
  }

  const unreachable = scenes
    .filter((s) => !visited.has(s.id))
    .map((s) => ({ id: s.id, title: s.title }));

  const deadEnds = scenes
    .filter((s) => !s.isEnding && (s.choicesOut ?? []).length === 0)
    .map((s) => ({ id: s.id, title: s.title }));

  const ok =
    !missingStart &&
    scenes.length > 0 &&
    unreachable.length === 0 &&
    deadEnds.length === 0;

  const details = { unreachable, deadEnds };
  if (missingStart) {
    details.missingStart = true;
  }

  return { ok, details };
}
