import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validateStoryForPublish } from '../src/services/publish.js';

describe('validateStoryForPublish (Rule 3)', () => {
  test('accepts a valid branching story', () => {
    const story = {
      startSceneId: 1,
      scenes: [
        { id: 1, title: 'Cellar', isEnding: false, choicesOut: [{ toSceneId: 2 }] },
        { id: 2, title: 'Exit', isEnding: true, choicesOut: [] },
      ],
    };

    const result = validateStoryForPublish(story);
    assert.equal(result.ok, true);
    assert.deepEqual(result.details, { unreachable: [], deadEnds: [] });
  });

  test('refuses a story with no start scene', () => {
    const story = {
      startSceneId: null,
      scenes: [{ id: 1, title: 'Cellar', isEnding: true, choicesOut: [] }],
    };

    const result = validateStoryForPublish(story);
    assert.equal(result.ok, false);
    assert.equal(result.details.missingStart, true);
    assert.deepEqual(result.details.unreachable, [{ id: 1, title: 'Cellar' }]);
  });

  test('refuses unreachable scenes and dead ends with structured details', () => {
    const story = {
      startSceneId: 1,
      scenes: [
        { id: 1, title: 'Start', isEnding: false, choicesOut: [{ toSceneId: 2 }] },
        { id: 2, title: 'The cellar', isEnding: false, choicesOut: [] },
        { id: 3, title: 'The attic', isEnding: true, choicesOut: [] },
      ],
    };

    const result = validateStoryForPublish(story);
    assert.equal(result.ok, false);
    assert.deepEqual(result.details.unreachable, [{ id: 3, title: 'The attic' }]);
    assert.deepEqual(result.details.deadEnds, [{ id: 2, title: 'The cellar' }]);
  });

  test('handles cycles without looping forever', () => {
    const story = {
      startSceneId: 1,
      scenes: [
        { id: 1, title: 'Room A', isEnding: false, choicesOut: [{ toSceneId: 2 }] },
        { id: 2, title: 'Room B', isEnding: false, choicesOut: [{ toSceneId: 1 }, { toSceneId: 3 }] },
        { id: 3, title: 'Ending', isEnding: true, choicesOut: [] },
      ],
    };

    const result = validateStoryForPublish(story);
    assert.equal(result.ok, true);
  });
});
