# Interactive Fiction

Web Programming 2 final project (EPITA). A full-stack web application for writing and playing branching choose-your-own-adventure stories, built with Node.js, Express 5, SQLite with Prisma 7, and vanilla JavaScript.

## Setup and Run (from a clean clone)

Requirements: Node.js 20+ (22 recommended).

```bash
git clone [https://github.com/Mishva30/interactive-fiction.git](https://github.com/Mishva30/interactive-fiction.git)
cd interactive-fiction
npm install
npm run setup
npm run seed
npm start

Then open http://localhost:3000 in your browser.

To run the automated test suite (uses an isolated prisma/test.db so prisma/dev.db is untouched):
npm test

## Team and Feature Split
We split the project by feature (not by front end vs. back end) so both of us work on Prisma, Express, vanilla JS (fetch + DOM), and tests:

Shared initial setup: Mishvaba initialized the repository, Express 5 server skeleton, Prisma 7 configuration, and initial 4-model schema (Story, Scene, Choice, Playthrough).

Partner A - Arkar Thurein:

Models used: Story, Scene
API: Story CRUD (GET/POST /api/stories, GET/PATCH/DELETE /api/stories/:id), Scene CRUD (GET/POST /api/stories/:id/scenes, GET/PATCH/DELETE /api/scenes/:id), story publishing (POST /api/stories/:id/publish), and story list filtering/pagination (?q=, ?published=, ?page=, ?perPage= capped at 50)
Front end: Story list screen with create form and filter (public/index.html, public/js/stories.js), Story editor screen (public/story.html, public/js/story.js), Scene editor screen (public/scene.html, public/js/scene.js), shared fetch helper (public/js/api.js), and seed script (prisma/seed.js)
Server rule owned: Rule 3 (Graph validation on publish) in src/services/publish.js (BFS reachability from startSceneId + dead-end detection)
Tests: Unit tests (tests/publish.test.js) and HTTP integration tests (tests/stories.test.js)

Partner B - Mishvaba Vaghela:

Models used: Choice, Playthrough
API: Choice CRUD (POST /api/scenes/:id/choices, PATCH/DELETE /api/choices/:id) and Playthrough routes (POST /api/plays, GET /api/plays/:id, POST /api/plays/:id/choices)
Front end: Choice editor (inside the scene editor) and Player screen
Server rules owned: Rule 1 (Choice stays inside the same story) and Rule 2 (Move legality enforced on the server)
Tests: Unit and HTTP tests for Rule 1 and Rule 2

## Design Decisions (Schema)

- **Start scene (`startSceneId` on `Story`):** We put an optional unique `startSceneId` on `Story` instead of an `isStart` boolean on `Scene`. This guarantees at the database level that a story can have at most one start scene. The trade-off is that `startSceneId` must be optional (`Int?`) because a story is created before its scenes exist, and it requires named relations between `Story` and `Scene`.

- **Named relations:** `Story` and `Scene` have two relations (`StoryScenes` for all scenes in a story, and `StoryStart` for the starting scene). `Scene` and `Choice` also have two relations (`ChoiceFrom` for outgoing choices, and `ChoiceTo` for incoming choices). Prisma requires explicit relation names whenever two models are linked more than once so it knows which foreign key matches which list.

- **`onDelete` rules:**
  - `Scene.story` (`Cascade`): deleting a story deletes all of its scenes.
  - `Story.startScene` (`SetNull`): deleting the start scene clears `startSceneId` instead of deleting the whole story.
  - `Choice.fromScene` (`Cascade`): deleting a scene removes choices that leave from it.
  - `Choice.toScene` (`Restrict`): deleting a scene that other choices still point to is blocked by the database rather than leaving broken links, so the API can handle it cleanly.
  - `Playthrough.story` and `Playthrough.currentScene` (`Cascade`): deleting a story or scene cleans up active playthroughs referencing it.

*(API status-code decisions and testing details will be added here as we implement them.)*

Why 409 Conflict rather than 400 Bad Request: 
400 means the request itself is malformed or has invalid input (for example, a blank title, a non-numeric :id, or a choice targeting a scene in another story). 409 means the request is well-formed, but it conflicts with the current state of the data on the server (publishing a story whose graph still has unreachable scenes or dead ends, deleting a scene that other choices still point to, or making a playthrough move that does not leave the current scene).

Level Reached and What Does Not Work
Partner A scope: Complete through Level 18 requirements (clean clone setup, full Story and Scene CRUD with validation and status codes, 204 empty responses, Story list / Story editor / Scene editor screens with the three states and res.ok checks, deliberate 409 handling on scene delete, Rule 3 BFS graph validation with structured details, filtering and capped pagination on GET /api/stories, 8-scene seed story, and passing unit + HTTP integration tests via npm test).