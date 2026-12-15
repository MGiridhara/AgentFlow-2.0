# AgentFlow - AI Agent Testing and Workflow Studio

AgentFlow is a local MERN visual workflow prototyping tool for constructing directed workflows, validating inputs, inspecting execution traces and saving reusable workflows. The prompt preview is deterministic; it is not a live LLM execution surface.

## Project architecture

- **Frontend:** React, React Flow and Vite.
- **Backend:** Express REST API.
- **Data:** Mongoose 9.13.4 with MongoDB driver 7.9.1 and MongoDB Community Server or MongoDB Atlas.
- **Authentication:** bcrypt password hashes and signed JWTs. Workflow and run records are scoped to the authenticated account.
- **Workflow engine:** Server-side graph validation and dependency-order execution. Execution results are persisted before the client animates the recorded trace.
- **Supported graph shape:** Each non-trigger node has one parent. Branching is supported; merging and cycles are not.

## Features

- Drag workflow nodes from the palette and connect their handles.
- Configure JSON triggers, text validation and prompt preview nodes.
- Transform text to uppercase and inspect execution output.
- Run conditional and HTTP/Gemini workflow templates.
- Save, load, rename and delete workflows.
- Inspect the latest 50 execution records.
- Import and export workflow JSON.
- Use template workflows and view execution analytics.
- Replay returned execution steps in the UI; this is recorded output rather than live streaming.

## Windows setup

Requirements:

- Node.js 22 LTS
- npm
- MongoDB Community Server or a configured MongoDB Atlas instance

From the repository root in a PowerShell terminal:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`. Register an account, run the demo workflow and save it. Open Workflows and Run history to verify persistence.

Stop a previous process using port 5000 before starting the project. The setup script creates `server/.env` with a random JWT secret only if missing. For Atlas, configure `MONGODB_URI` locally. Never commit or share `.env` files or credentials.

For Gemini integration, provide your own API key and model settings locally; model availability and quotas depend on the account. Prompt preview and the text-processing template do not require an external service.

## API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET/POST /api/workflows`
- `PUT/DELETE /api/workflows/:id`
- `POST /api/run`
- `GET /api/runs`
- `GET /api/health`

Protected routes require a bearer JWT. The health route is public.

## CodeZero development activities

Four CodeZero activities were completed:

1. Architecture analysis and workflow/API/schema review.
2. Security analysis and dependency upgrade to Mongoose 9.13.4 and MongoDB driver 7.9.1.
3. Code refactoring and validation-function reuse.
4. Automated testing expansion and debugging.

See `CODE0-LOG.md` for the activity record.

## Frigga assessment verification

The following results are verified project evidence:

- 19 automated backend test cases pass with zero failures.
- The React/Vite frontend production build completes successfully.
- Mongoose is at 9.13.4.
- The MongoDB driver is at 7.9.1.
- Backend and frontend npm audit checks report zero vulnerabilities.

Browser workflows, live external API calls and MongoDB integration remain pending manual verification. See `TESTING.md` for the checklist and result status.

## Known limitations

- Local development only; no real-time collaboration, scheduling or production deployment configuration.
- Workflow nodes have a single input and graph merging/cycles are not supported.
- The prompt preview is deterministic and does not perform real AI inference unless separately configured.
- HTTP/Gemini integrations depend on local configuration and external service availability.
- JWT state in session storage is accessible to scripts; production would require hardened authentication and HTTPS.
- Full browser and database integration testing has not been completed.
- The condition node evaluates a result and reports `matched`; it does not route workflow branches.
- Screenshots and live environment demonstrations are not claimed until they are captured manually.
- Live Gemini AI execution depends on external API
  availability and API credentials.
- During demonstration testing, the Gemini API
  returned HTTP 503 (Service Unavailable).
- Prompt Preview works independently of the
  external AI service.
- The Condition node evaluates Boolean conditions
  but does not implement conditional branch routing.
