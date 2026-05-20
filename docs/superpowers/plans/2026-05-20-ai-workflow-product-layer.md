# AI Workflow Product Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add visible CRM surfaces for feedback intake, playbooks, multilingual lead intelligence, Telegram/OpenAI intake, and review-first AI workflows.

**Architecture:** Implement this as phased vertical slices. Keep API resources seed-backed and testable first, add focused web data modules, then render compact workspace screens in the existing React shell. External Telegram/OpenAI integration comes after local UI/API foundations and uses environment variables only from ignored `.env` files.

**Tech Stack:** TypeScript, Express, React, Vite, Vitest, Supertest, Telegram Bot API polling, OpenAI Responses API structured outputs.

---

## File Structure

- Modify `packages/database/src/enums.ts`: add feedback and playbook enum arrays.
- Modify `packages/database/src/seed-data.ts`: add sample feedback items and playbooks.
- Modify `packages/database/src/seed-data.test.ts`: verify feedback/playbook seed consistency.
- Modify `apps/api/src/crm-store.ts`: seed new resources.
- Modify `apps/api/src/crm-resources.ts`: expose and validate new resources.
- Modify `apps/api/src/app.test.ts`: cover feedback CRUD/listing and playbook listing.
- Create `apps/web/src/data/api-feedback.ts`: transform feedback API data for UI.
- Create `apps/web/src/data/api-feedback.test.ts`: test feedback transforms and create path.
- Create `apps/web/src/data/api-playbooks.ts`: transform playbook API data for UI.
- Create `apps/web/src/data/api-playbooks.test.ts`: test playbook transforms.
- Modify `apps/web/src/App.tsx`: add `Feedback` and `Playbooks` navigation sections.
- Modify `apps/web/src/styles.css`: style feedback/playbook panels in the current theme.
- Modify `.env.example`: add Telegram/OpenAI variables.
- Create `docs/integrations/telegram-openai-local.md`: local polling setup instructions.

## Phase 1: Feedback Intake Foundation

### Task 1: Feedback Seed and API Resource

**Files:**
- Modify: `packages/database/src/enums.ts`
- Modify: `packages/database/src/seed-data.ts`
- Modify: `packages/database/src/seed-data.test.ts`
- Modify: `apps/api/src/crm-store.ts`
- Modify: `apps/api/src/crm-resources.ts`
- Modify: `apps/api/src/app.test.ts`

- [ ] **Step 1: Write failing database seed tests**

Add a test that imports `sampleFeedbackItems` and verifies every item has an allowed `requestType`, `priority`, and `status`.

- [ ] **Step 2: Run database tests and verify RED**

Run: `npm test --workspace packages/database -- seed-data.test.ts`

Expected: FAIL because feedback seed data does not exist.

- [ ] **Step 3: Add feedback enums and sample feedback**

Add:

```ts
export const feedbackSources = ["in_app", "telegram", "email", "support"] as const;
export const feedbackRequestTypes = ["feature", "bug", "ux_pain", "question", "automation_idea"] as const;
export const feedbackPriorities = ["low", "medium", "high", "urgent"] as const;
export const feedbackStatuses = ["new", "triaged", "planned", "implemented", "declined"] as const;
```

Add at least two `sampleFeedbackItems`, including one in-app UX request and one automation idea.

- [ ] **Step 4: Run database tests and verify GREEN**

Run: `npm test --workspace packages/database -- seed-data.test.ts`

Expected: PASS.

- [ ] **Step 5: Write failing API tests**

Add API tests for:

- `GET /api/feedback-items`
- `POST /api/feedback-items`
- invalid feedback `requestType`

- [ ] **Step 6: Run API tests and verify RED**

Run: `npm test --workspace apps/api`

Expected: FAIL because `feedback-items` is not registered.

- [ ] **Step 7: Register feedback resource**

Seed `feedback-items` in `crm-store.ts` and add a resource definition in `crm-resources.ts` with enum validation.

- [ ] **Step 8: Run API tests and verify GREEN**

Run: `npm test --workspace apps/api`

Expected: PASS.

- [ ] **Step 9: Commit**

Run:

```powershell
git add packages/database/src apps/api/src
git commit -m "Add feedback intake API resource"
```

### Task 2: Feedback Web Inbox and Capture

**Files:**
- Create: `apps/web/src/data/api-feedback.ts`
- Create: `apps/web/src/data/api-feedback.test.ts`
- Modify: `apps/web/src/App.tsx`
- Modify: `apps/web/src/styles.css`

- [ ] **Step 1: Write failing web data tests**

Cover:

- feedback API rows become inbox rows;
- `createFeedback()` posts to `/api/feedback-items`;
- context fields are included in the request body.

- [ ] **Step 2: Run web tests and verify RED**

Run: `npm test --workspace apps/web -- api-feedback.test.ts`

Expected: FAIL because `api-feedback.ts` does not exist.

- [ ] **Step 3: Implement feedback data module**

Export:

- `createFeedbackInboxViewModelFromApi()`
- `loadFeedbackInboxViewModel()`
- `createFeedback()`

- [ ] **Step 4: Run web tests and verify GREEN**

Run: `npm test --workspace apps/web -- api-feedback.test.ts`

Expected: PASS.

- [ ] **Step 5: Add Feedback navigation and UI**

Add `Feedback` to navigation. Render:

- KPI summary: total, new, planned;
- inbox table;
- compact feedback form;
- automatic current section context.

- [ ] **Step 6: Verify in browser**

Open `http://127.0.0.1:5174/`, navigate to `Feedback`, submit a test item, and verify it appears in the inbox.

- [ ] **Step 7: Run verification and commit**

Run:

```powershell
npm test
npm run typecheck
npm run build
git add apps/web/src
git commit -m "Add feedback inbox screen"
```

## Phase 2: Playbook Library Foundation

### Task 3: Playbook Seed and API Resource

**Files:**
- Modify: `packages/database/src/enums.ts`
- Modify: `packages/database/src/seed-data.ts`
- Modify: `packages/database/src/seed-data.test.ts`
- Modify: `apps/api/src/crm-store.ts`
- Modify: `apps/api/src/crm-resources.ts`
- Modify: `apps/api/src/app.test.ts`

- [ ] **Step 1: Write failing seed/API tests**

Cover `samplePlaybooks` with required fields and `GET /api/playbooks`.

- [ ] **Step 2: Add playbook seed data**

Add playbooks:

- Lead Intake
- KP Follow-up
- Cold Outreach
- Lead Research
- Client Strategy
- Product Feedback Intake

- [ ] **Step 3: Register playbook API resource**

Expose `/api/playbooks` as read/write draft resource with enum validation for status and safety mode.

- [ ] **Step 4: Run tests and commit**

Run:

```powershell
npm test --workspace packages/database
npm test --workspace apps/api
git add packages/database/src apps/api/src
git commit -m "Add playbook library API resource"
```

### Task 4: Playbooks UI

**Files:**
- Create: `apps/web/src/data/api-playbooks.ts`
- Create: `apps/web/src/data/api-playbooks.test.ts`
- Modify: `apps/web/src/App.tsx`
- Modify: `apps/web/src/styles.css`

- [ ] **Step 1: Write web data tests**

Cover playbook transforms: objective, trigger, steps, templates, safety mode.

- [ ] **Step 2: Implement data module**

Export `loadPlaybookLibraryViewModel()`.

- [ ] **Step 3: Add Playbooks screen**

Render visible workflow mechanics as cards/list rows with:

- objective;
- trigger;
- steps;
- template preview;
- `review required` badge.

- [ ] **Step 4: Run browser verification and commit**

Run:

```powershell
npm test
npm run typecheck
npm run build
git add apps/web/src
git commit -m "Add playbook library screen"
```

## Phase 3: Language and Lead Intelligence

### Task 5: Lead Intelligence Data

**Files:**
- Modify: `packages/database/src/seed-data.ts`
- Modify: `apps/api/src/app.test.ts`
- Modify: `apps/web/src/data/api-crm.ts`
- Modify: `apps/web/src/data/api-crm.test.ts`

- [ ] **Step 1: Add tests for language fields and lead intelligence**

Verify selected lead details include preferred language, detected language, original input, and intelligence summary.

- [ ] **Step 2: Add fields to seed/API transforms**

Keep raw input separate from AI summary.

- [ ] **Step 3: Render detail panel**

Add compact sections:

- Language
- Original input
- AI summary
- Missing information
- Suggested next reply

- [ ] **Step 4: Verify and commit**

Run all checks and commit as `Add lead intelligence panel`.

## Phase 4: Telegram/OpenAI Local Intake

### Task 6: ENV and Local Instructions

**Files:**
- Modify: `.env.example`
- Create: `docs/integrations/telegram-openai-local.md`

- [ ] **Step 1: Add env variables**

Add:

```env
OPENAI_API_KEY=""
OPENAI_MODEL="gpt-4o-mini"
TELEGRAM_BOT_TOKEN=""
TELEGRAM_ALLOWED_CHAT_IDS=""
TELEGRAM_POLL_INTERVAL_MS=2500
CRM_API_BASE_URL="http://127.0.0.1:4100"
```

- [ ] **Step 2: Document local test flow**

Include:

- how to create a bot via BotFather;
- how to set `.env`;
- how to run API and worker;
- how to send a test lead message;
- how to verify the lead appears in CRM.

### Task 7: Polling Worker

**Files:**
- Create: `apps/api/src/integrations/telegram-polling.ts`
- Create: `apps/api/src/integrations/openai-lead-parser.ts`
- Create: `apps/api/src/integrations/telegram-worker.ts`
- Modify: `apps/api/package.json`
- Create tests under `apps/api/src/integrations/*.test.ts`

- [ ] **Step 1: Write parser tests with mocked OpenAI response**

Verify raw Telegram text becomes a lead draft.

- [ ] **Step 2: Implement parser using structured output**

Use OpenAI only behind a small interface so tests can mock it.

- [ ] **Step 3: Write Telegram update parsing tests**

Verify text messages from allowed chat IDs are accepted and disallowed chats are ignored.

- [ ] **Step 4: Implement polling worker**

Use `getUpdates`, call parser, post Client + Lead to `CRM_API_BASE_URL`, then send Telegram confirmation.

- [ ] **Step 5: Verify manually**

Run API, run worker, send a Telegram message, confirm a new lead appears in the CRM UI.

## Phase 5: Research, Strategy, and Scheduling

These slices come after Feedback, Playbooks, Lead Intelligence, and Telegram/OpenAI intake:

- assisted `Research Lead`;
- `Prompt to Task Plan`;
- editable message templates;
- prompt-to-playbook draft;
- scheduler for review-first follow-ups;
- public URL monitoring with explicit user approval.

## Self-Review

- The plan is split into independently useful vertical slices.
- Feedback and Playbooks come before external AI/Telegram secrets.
- No automatic client communication is implemented in early phases.
- Every generated or automated action remains visible in the UI.
