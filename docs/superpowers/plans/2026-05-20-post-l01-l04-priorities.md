# Post L01-L04 Implementation Priorities

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Continue after functional L01-L04 coverage without drifting into side ideas.

**Architecture:** Keep L01-L04 as the product spine. First make the existing workflow screens feel clean, compact, and mobile-friendly; then refine action ergonomics; only then expand AI and integration depth.

**Tech Stack:** React, TypeScript, Vite, Vitest, Express API, in-app browser verification.

---

### Priority 1: Visual Polish for L01-L04

**Files:**
- Modify: `apps/web/src/App.tsx`
- Modify: `apps/web/src/styles.css`
- Modify: `apps/web/src/data/workflow-priorities.ts`

- [x] Replace the broken mixed-language page subtitle with English workflow-specific copy.
- [x] Turn L01, L02, L03, and L04 KPI blocks into compact summary widgets.
- [x] Tighten raw intake form fields and row action buttons for mobile scanning.
- [ ] Continue polishing L01 lead detail modal density and status/action grouping.

### Priority 2: Workflow Action Ergonomics

**Files:**
- Modify: `apps/web/src/App.tsx`
- Modify: `apps/web/src/data/api-crm.ts`
- Modify: `apps/web/src/data/api-entity-workspaces.ts`

- [ ] Group L01 lead actions into a single obvious workflow action strip.
- [ ] Group L02 cold target actions by cadence, response, and conversion.
- [ ] Show L03 readiness state inline after Save Links and Assign Lead.
- [ ] Add L04 status action grouping for draft, review, schedule, and publish.

### Priority 3: AI and Integrations

**Files:**
- Modify: `apps/api/src/integrations/*`
- Modify: `docs/integrations/telegram-openai-local.md`
- Modify: `apps/web/src/App.tsx`

- [ ] Wire a real Telegram test flow into the L01 intake path.
- [ ] Add safe settings guidance for AI and integration keys.
- [ ] Expand lead parsing and response drafting after the workflow UI is usable.
