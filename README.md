# Mock Test Taker

A Vite + React app for organizing study materials and taking practice tests. Manage courses, chapters, and questions (with rich options, images, and explanations), then run timed or self-paced tests with configurable feedback.

## Features
- Create, edit, and delete courses, chapters, and questions with answer options.
- Attach images to questions; stored in browser IndexedDB to keep backups small.
- Import/export database to keep your study set portable; localStorage keeps progress offline.
- Two feedback modes (instant vs. summary) when running tests.
- Dockerfile and Compose for production-style builds behind Nginx.

## Tech Stack
- React 18 + TypeScript
- Vite for bundling/dev server
- TailwindCSS for styling
- sql.js for client-side database; IndexedDB for image storage
- Nginx-serving static build (Docker)

## Getting Started
Prereqs: Node.js 18+ and npm.

```bash
npm install
npm run dev -- --host --port 5173
```
Dev server will print a URL (defaults to http://localhost:5173).

### Scripts
- `npm run dev` – start Vite dev server
- `npm run build` – type-check then build production assets to `dist/`
- `npm run preview` – preview the production build locally

## Data & Backups
- The question DB lives in `localStorage` (key `mock-test-taker.db`).
- Question images are saved in IndexedDB (`mock-test-image-store`).
- Use the in-app import/export controls to back up or move your data between browsers.

## Docker
Build and run the production image locally:

```bash
docker build -t mock-test-taker .
docker run -p 5175:80 mock-test-taker
```

Or use Compose (mapped to `http://localhost:5175`):

```bash
docker compose up -d
```

## Deployment Notes
- The static files from `dist/` can be served by any static host. The provided Nginx image matches the Dockerfile.
- Because data is stored in the browser, clearing storage will remove your content—export before deployments that reset storage.

## License
MIT License. See [LICENSE](LICENSE).
