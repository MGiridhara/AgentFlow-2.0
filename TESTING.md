# Testing
Automated engine tests: six passed in the generation environment (Node 22). Frontend build and live integration not verified.

Manual checklist (record actual outcomes):
- Register, log out, log in; reject wrong password and duplicate email.
- Run default demo; inspect uppercase output and successful validation.
- Change validation configuration to MISSING; run and confirm failure.
- Disconnect a node; run and confirm graph validation error.
- Drag a prompt node, connect it to a node, run and inspect labeled deterministic preview.
- Save workflow, refresh, load, rename and save, then delete.
- Confirm execution history persists after refresh.
- Create another account and confirm it cannot see first account records.
- Run npm audit for both packages and address findings before publishing.

V2: 10 engine tests passed, including mocked Gemini/HTTP adapters, condition and private URL rejection. Live API calls, frontend build and MongoDB integration not verified here. Manually test templates, import/export, analytics, invalid API key, failed condition, and user isolation. Condition false returns matched:false (not a failed execution).
