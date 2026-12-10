# Interactive Fiction

Web Programming 2 final project (EPITA). A full-stack web application for writing and playing branching choose-your-own-adventure stories, built with Node.js, Express 5, SQLite with Prisma 7, and vanilla JavaScript.

## Setup and Run (from a clean clone)

Requirements: Node.js 20+ (22 recommended).

```bash
git clone [https://github.com/Mishva30/interactive-fiction.git](https://github.com/Mishva30/interactive-fiction.git)
cd interactive-fiction
npm install
npm run setup
npm start
```
Then open http://localhost:3000 in your browser.

## Team and Feature Split
We split the project by feature (not by front end vs. back end) so both of us work on Prisma, Express, vanilla JS (fetch + DOM), and tests:

Shared initial setup: Mishvaba initialized the repository, Express 5 server skeleton, Prisma 7 configuration, and initial 4-model schema (Story, Scene, Choice, Playthrough).

Partner A - Arkar Thurein:

Models used: Story, Scene
API: Story CRUD (GET/POST /api/stories, GET/PATCH/DELETE /api/stories/:id), Scene CRUD (GET/POST /api/stories/:id/scenes, GET/PATCH/DELETE /api/scenes/:id), story publishing (POST /api/stories/:id/publish), and story list filtering/pagination
Front end: Story list screen (with create form), Story editor screen, Scene editor screen
Server rule owned: Rule 3 (Graph validation on publish) - checking start scene, reachability from the start, and dead ends
Tests: Unit and HTTP tests for Story/Scene CRUD and Rule 3

Partner B - Mishvaba Vaghela:

Models used: Choice, Playthrough
API: Choice CRUD (POST /api/scenes/:id/choices, PATCH/DELETE /api/choices/:id) and Playthrough routes (POST /api/plays, GET /api/plays/:id, POST /api/plays/:id/choices)
Front end: Choice editor (inside the scene editor) and Player screen
Server rules owned: Rule 1 (Choice stays inside the same story) and Rule 2 (Move legality enforced on the server)
Tests: Unit and HTTP tests for Rule 1 and Rule 2

## Design Decisions (Schema)