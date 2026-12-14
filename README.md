# AgentFlow — AI Agent Testing & Workflow Studio
A local MERN visual workflow prototyping tool. Developers can construct directed workflows, validate inputs, inspect execution traces and save reusable workflows. The prompt preview is deterministic, not a real LLM. No external API calls or paid keys are needed.

## Features
Drag nodes from the palette, connect handles, configure JSON triggers and text validation, transform input to uppercase, preview prompt payloads and inspect output. Save/load/delete workflows and inspect the latest 50 execution records. Accounts use bcrypt password hashes and signed JWTs; records are scoped to their owner.

## Architecture
React + React Flow + Vite → Express REST API → Mongoose → MongoDB. The server-side engine validates graph topology and executes nodes in dependency order. Each non-trigger node has one parent; branching is supported, merging and cycles are not. Execution results are persisted before the client animates the trace (not live streaming).

## Windows setup
Requires Node.js 22 LTS, npm and running MongoDB Community Server. Extract ZIP, open AgentFlow folder in VS Code, open PowerShell terminal:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1
npm run dev
```
Open http://localhost:5173 (or the URL Vite prints). Register an account. Click Run workflow to execute the built-in demo, then Save. Open Workflows and Run history to verify persistence. Stop any previous project using port 5000 first. Keep the terminal running. The setup script creates server/.env with a random secret only if missing. For Atlas, edit MONGODB_URI in that file. Never commit .env.

## Testing
`npm test` runs engine unit tests. `npm run build` builds the frontend. `npm audit --prefix server` and `npm audit --prefix client` check installed dependencies. See TESTING.md for manual checks.

## API
POST /api/auth/register, POST /api/auth/login; GET/POST /api/workflows; PUT/DELETE /api/workflows/:id; POST /api/run; GET /api/runs. Protected routes require Bearer JWT. GET /api/health is public.

## Screenshots / demo
Add your actual screenshots of the editor, successful execution, failed validation and history here before submission. No screenshots are claimed yet.

## Code0 development experience
Complete CODE0-LOG.md with actual activities and summarize them here before submission. The initial scaffold was generated with ChatGPT, not Code0. Independently verify and explain all code.

## Limitations
Local development only; no real AI inference, HTTP request nodes, collaborative editing, scheduling, or deployment. Single-input nodes only. JWT is stored in sessionStorage, which is accessible to scripts; production needs HTTPS, hardened authentication and further security review. Full browser and database integration tests have not been performed in the generation environment.

## Version 2.0 upgrade
Use a separate extracted folder. Stop V1 first. Copy your old `server/.env` into the new server folder to retain the same database and signing secret, or run setup to generate a new one. Existing users/workflows use the same local database by default. Sign in again if needed.

For real Gemini inference, obtain your own key at https://aistudio.google.com/apikey and add `GEMINI_API_KEY=...` and `GEMINI_MODEL=gemini-2.5-flash` to server/.env, then restart. Model availability and quotas depend on your account. Never commit .env or send sensitive input to external services. Prompt preview remains deterministic. HTTP GET accepts only HTTPS URLs on jsonplaceholder.typicode.com, dummyjson.com, api.github.com; redirects blocked, 15-second timeout, 100 KB response cap. Condition node accepts JSON such as {"contains":"title"} and returns matched/value; it does not route branches. Templates, JSON import/export and analytics for the latest 50 runs are available in the UI. Execution colors replay returned steps, not live streaming. No external services are required for the text processing template.

## Verification
Run `npm test --prefix server`, `npm run build --prefix client`, and `npm audit --prefix server` / `npm audit --prefix client`. Test the public API template and Gemini template locally; external calls and browser integration were not verified in the packaging environment. Code0 log must reflect your actual use, not generated claims.
