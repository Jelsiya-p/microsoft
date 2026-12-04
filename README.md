# Azure Support Intelligence — Milestone 1

AI Supervisor, ticket review and AI Trainer platform for Azure community support.
This milestone is a **fully interactive frontend prototype using mock data**. No real AI agent,
Azure service or backend is connected, and the UI says so on every screen.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000 (redirects to /supervisor)
npm test             # unit tests for the simulator, review queue and validation logic
npm run lint
npm run build        # standard Next.js production build
```

Requires Node.js 20.9 or later. Optional settings are listed in [.env.example](./.env.example).

## Demo scenario (completion criteria)

1. **AI Supervisor** (`/supervisor`, the default page) – filter tickets, choose *To review*, *Reviewed* or *Failed*
   on the welcome card, and press **LOAD NEXT TICKET**. Switch between AI Supervisor and AI Trainer with the toggle in the title bar.
2. **Ticket review** – `AZ-QA-1024` (App Service HTTP 500) shows the question, the v1.0 AI response
   and the historical accepted resolution. The response has documentation links but **no portal action**.
3. Press **FAIL**, choose *Missing self-service action*, explain the problem, keep **Mark as bad fail** on,
   then **CONFIRM FAILURE**.
4. **Open in AI Trainer** – the trainer loads the same ticket (Chat › *Ticket ID*), its supervisor feedback and the
   matching tool `app_service_http_500`. Any ticket can also be loaded with the ✎ next to *Ticket ID*.
5. Press **Apply suggested instruction** (or edit the tool's description, questions, instructions and self-service actions).
6. Press **Simulate** – the draft now returns an *Open App Service diagnostics* portal card,
   a guided Log stream workflow and “What to inspect” guidance. Use **Compare with previous**.
7. **Publish changes** – re-run the original ticket, run the regression suite (App Service 500,
   Function timeout, Storage auth, VM connectivity), review the validation checks and **APPROVE CHANGES**.
   v1.1 is recorded as approved in the mock environment; the ticket becomes *Retrained*.

PASS records the evaluation and moves to the next eligible ticket. **Reset demo data** (avatar menu, top right) restores the seed data.

The agent configuration history page (`/agents`) is kept for future use but is not linked from the UI.

## How the prototype works

| Concern | Implementation |
| --- | --- |
| Data contracts | `src/types` – `SupportTicket`, `AIResponse`, `ActionLink`, `Evaluation`, `AgentConfiguration`, … (UI-independent) |
| Mock data | `src/mock-data` – tickets modelled on public Microsoft Q&A questions, scenario knowledge, baseline config v1.0, link registry |
| Services | `src/services` – ticket retrieval, evaluation submission, failed-ticket retrieval, configuration management, response simulation, publishing. All async so they can be swapped for API clients. |
| Persistence | `src/services/mock/repository.ts` – in-memory state mirrored to `localStorage` so the workflow survives navigation and reloads |
| Agent model | An agent revision holds global instructions, a response template and **tools** – one per Azure scenario, each with a description, example questions and keywords (classifier), instructions (rules) and selected self-service actions. |
| Response generation | `src/lib/simulation-engine.ts` – **deterministic simulation**. The question is matched to a tool; keywords in the global and tool instructions switch on behaviours (portal actions, inspection guidance, impact & permissions, security, escalation…); content comes from the scenario library. `ResponseGenerator` in `simulation-service.ts` is the seam for a future agent API. |
| Validation | `src/lib/validation.ts` – checks the retest against the original failure reason, rule compliance, link registry/validation status and regressions |

### Self-service links

The agent can only use links from the registry (`src/mock-data/action-links.ts`).
Each link records destination type (Azure Portal, Microsoft Learn, guided workflow, human escalation), URL,
source, validation status, Azure service, required permissions and last verified date.

- **Microsoft Learn** links were checked (HTTP 200) on 2026-12-04 and are marked *Verified*.
- **Azure Portal / guided** links are clearly marked *Demo*: they open the generic resource list and show
  the remaining blade path, because resource-specific deep links need the customer's resource ID.
- Nothing is executed in Azure; the customer stays in control of every change.

## Azure App Service readiness

`next.config.ts` uses `output: "standalone"`.

```bash
npm run build:standalone   # builds and copies public/ and .next/static into .next/standalone
npm run start:standalone   # node .next/standalone/server.js (honours PORT)
```

Deploy the contents of `.next/standalone` to a Node.js 20+ App Service with startup command
`node server.js`. No credentials, service URLs or Azure resources are required at this stage.
