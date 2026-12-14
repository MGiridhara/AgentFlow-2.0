# Testing

## Verified automated results

These results are the verified assessment evidence:

| Check | Result |
|---|---|
| Automated backend tests | 19 passed, 0 failed |
| Frontend production build | Successful |
| Mongoose version | 9.13.4 |
| MongoDB driver version | 7.9.1 |
| Backend `npm audit` | Zero reported vulnerabilities |
| Frontend `npm audit` | Zero reported vulnerabilities |

Automated coverage includes workflow triggers and configuration, Gemini and HTTP failure handling, conditional evaluation, workflow execution errors and private-URL rejection through mocked adapters. Mocked tests validate application behavior but do not prove live provider or database integration.

## Commands

Run from the repository root:

```powershell
npm test --prefix server
npm run build --prefix client
npm audit --prefix server
npm audit --prefix client
```

## Pending manual tests

The items below are not claimed as passed. Record a date and result for each item after running it in a browser or local environment.

- Start MongoDB and the backend.
- Register, log out and log in.
- Reject duplicate email and incorrect password.
- Run the default demo and verify uppercase output.
- Change a validation setting to `MISSING` and confirm a failed execution.
- Disconnect a node and confirm graph validation fails.
- Drag a prompt node, connect it to another node and inspect deterministic preview output.
- Save a workflow, refresh, load, rename and delete it.
- Confirm execution history persists after refresh.
- Create another account and confirm it cannot see the first account's records.
- Test HTTP and Gemini templates with valid local configuration.
- Test an invalid Gemini API key and confirm the error is handled.
- Test a false condition; `matched:false` is an evaluated result, not a failed execution.
- Test workflow import/export.
- Review template analytics and the latest 50 run records.
- Test private-IP and redirect restrictions for HTTP requests.
- Capture screenshots of the editor, successful execution, validation failure and history.

## Known limitations

- No live browser or database integration is claimed until the pending checklist is completed.
- Public API calls, Gemini calls and HTTP template calls depend on external availability and local credentials.
- The prompt preview is deterministic and is not proof of real LLM inference.
- The condition node evaluates conditions but does not route workflow branches.
- Session storage authentication must be hardened before production use.
