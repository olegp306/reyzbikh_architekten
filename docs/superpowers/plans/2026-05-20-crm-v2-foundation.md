# CRM v2 Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Build the first working CRM v2 vertical slice: TypeScript monorepo, database schema, seed data, backend API foundation, and React CRM shell matching the approved mockup.

**Architecture:** Use a workspace monorepo with `apps/api`, `apps/web`, and `packages/database`. The database package owns Prisma schema, generated client, seed data, and domain fixtures; the API exposes typed JSON endpoints; the web app consumes those endpoints and renders the operational table/detail UI.

**Tech Stack:** Node.js, TypeScript, React, Vite, Express, Prisma, PostgreSQL-compatible schema with SQLite local fallback for frictionless development, Vitest, ESLint.

---

## File Structure

- Create `package.json`: root npm workspaces and scripts.
- Create `tsconfig.base.json`: shared TypeScript compiler options.
- Create `.gitignore`: dependency, build, environment, database, and worktree ignores.
- Create `.env.example`: local environment variables.
- Create `packages/database/prisma/schema.prisma`: CRM v2 schema.
- Create `packages/database/src/enums.ts`: normalized CRM enums used by tests and seed.
- Create `packages/database/src/seed-data.ts`: deterministic sample records from the product model.
- Create `packages/database/src/id.ts`: ID formatting helpers.
- Create `packages/database/src/id.test.ts`: TDD coverage for ID helpers.
- Create `packages/database/src/seed-data.test.ts`: TDD coverage for seed relationships and enum values.
- Create `packages/database/prisma/seed.ts`: Prisma seed script.
- Create `apps/api/src/app.ts`: Express app and routes.
- Create `apps/api/src/server.ts`: API process entrypoint.
- Create `apps/api/src/app.test.ts`: API health and list endpoint tests.
- Create `apps/web/src/App.tsx`: CRM shell.
- Create `apps/web/src/main.tsx`: React entrypoint.
- Create `apps/web/src/styles.css`: approved dense operational UI styling.
- Create `apps/web/src/data/sample-crm.ts`: temporary frontend sample data until API integration.
- Create `apps/web/src/data/sample-crm.test.ts`: coverage for visible dashboard/table data.
- Create `apps/web/index.html`: Vite HTML entrypoint.
- Create `README.md`: setup, scripts, and project overview.

## Task 1: Root Project Foundation

**Files:**
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `README.md`

- [x] **Step 1: Write root workspace files**

Create root scripts:

```json
{
  "name": "reyzbikh-architekten-crm",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev": "npm run dev --workspace apps/web",
    "dev:api": "npm run dev --workspace apps/api",
    "build": "npm run build --workspaces --if-present",
    "test": "npm run test --workspaces --if-present",
    "typecheck": "npm run typecheck --workspaces --if-present",
    "lint": "npm run lint --workspaces --if-present",
    "db:generate": "npm run db:generate --workspace packages/database",
    "db:migrate": "npm run db:migrate --workspace packages/database",
    "db:seed": "npm run db:seed --workspace packages/database"
  },
  "devDependencies": {
    "@types/node": "^20.17.10",
    "eslint": "^9.17.0",
    "typescript": "^5.7.2"
  }
}
```

- [x] **Step 2: Install dependencies**

Run: `npm install`

Expected: `package-lock.json` is created and install completes with exit code 0.

- [x] **Step 3: Run baseline verification**

Run: `npm test`

Expected: no workspace tests exist yet; command exits successfully or reports no test scripts.

## Task 2: Database Domain Package with TDD

**Files:**
- Create: `packages/database/package.json`
- Create: `packages/database/tsconfig.json`
- Create: `packages/database/vitest.config.ts`
- Create: `packages/database/src/id.test.ts`
- Create: `packages/database/src/id.ts`
- Create: `packages/database/src/enums.ts`
- Create: `packages/database/src/seed-data.test.ts`
- Create: `packages/database/src/seed-data.ts`
- Create: `packages/database/prisma/schema.prisma`
- Create: `packages/database/prisma/seed.ts`

- [x] **Step 1: Write failing ID tests**

```ts
import { describe, expect, it } from "vitest";
import { formatCrmId, nextSequenceNumber } from "./id";

describe("formatCrmId", () => {
  it("formats CRM ids with prefix, year, and three digit sequence", () => {
    expect(formatCrmId("L", 2026, 14)).toBe("L-2026-014");
    expect(formatCrmId("TASK", 2026, 2)).toBe("TASK-2026-002");
  });

  it("increments from the largest sequence for the same prefix and year", () => {
    expect(nextSequenceNumber(["L-2026-001", "L-2026-014", "L-2025-099"], "L", 2026)).toBe(15);
  });
});
```

- [x] **Step 2: Run ID tests and verify RED**

Run: `npm test --workspace packages/database -- id.test.ts`

Expected: FAIL because `packages/database/src/id.ts` does not exist.

- [x] **Step 3: Implement ID helper**

```ts
export function formatCrmId(prefix: string, year: number, sequence: number): string {
  return `${prefix}-${year}-${String(sequence).padStart(3, "0")}`;
}

export function nextSequenceNumber(existingIds: string[], prefix: string, year: number): number {
  const marker = `${prefix}-${year}-`;
  const max = existingIds
    .filter((id) => id.startsWith(marker))
    .map((id) => Number(id.slice(marker.length)))
    .filter((value) => Number.isFinite(value))
    .reduce((highest, value) => Math.max(highest, value), 0);

  return max + 1;
}
```

- [x] **Step 4: Run ID tests and verify GREEN**

Run: `npm test --workspace packages/database -- id.test.ts`

Expected: PASS.

- [x] **Step 5: Write seed data relationship tests**

```ts
import { describe, expect, it } from "vitest";
import { leadStatuses, projectStatuses } from "./enums";
import { sampleClients, sampleLeads, sampleProjects } from "./seed-data";

describe("seed data", () => {
  it("links every sample lead to an existing client", () => {
    const clientIds = new Set(sampleClients.map((client) => client.id));
    expect(sampleLeads.every((lead) => clientIds.has(lead.clientId))).toBe(true);
  });

  it("uses normalized lead and project statuses", () => {
    expect(sampleLeads.every((lead) => leadStatuses.includes(lead.status))).toBe(true);
    expect(sampleProjects.every((project) => projectStatuses.includes(project.status))).toBe(true);
  });
});
```

- [x] **Step 6: Run seed tests and verify RED**

Run: `npm test --workspace packages/database -- seed-data.test.ts`

Expected: FAIL because enums and seed data do not exist.

- [x] **Step 7: Implement enums, seed data, Prisma schema, and seed script**

Implement normalized enum arrays for client, lead, project, task, document, team, content, activity, and cold outreach statuses. Implement sample records for at least two clients, three leads, one project, two cold targets, activities, tasks, documents, project team rows, price table rows, and content cases.

Create a Prisma schema with models:

- `Client`
- `Lead`
- `Project`
- `PriceRow`
- `ColdTarget`
- `Activity`
- `Task`
- `Document`
- `ProjectTeamMember`
- `ContentCase`

Use string CRM IDs as primary keys.

- [x] **Step 8: Run database tests and verify GREEN**

Run: `npm test --workspace packages/database`

Expected: PASS.

- [x] **Step 9: Generate Prisma client**

Run: `npm run db:generate --workspace packages/database`

Expected: Prisma client generation succeeds.

## Task 3: Backend API with TDD

**Files:**
- Create: `apps/api/package.json`
- Create: `apps/api/tsconfig.json`
- Create: `apps/api/vitest.config.ts`
- Create: `apps/api/src/app.test.ts`
- Create: `apps/api/src/app.ts`
- Create: `apps/api/src/server.ts`

- [x] **Step 1: Write failing API tests**

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("CRM API", () => {
  const app = createApp();

  it("returns health status", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", service: "reyzbikh-crm-api" });
  });

  it("lists sample leads with related client names", async () => {
    const response = await request(app).get("/api/leads");
    expect(response.status).toBe(200);
    expect(response.body.items[0]).toMatchObject({
      id: "L-2026-014",
      clientName: "Fam. Mueller"
    });
  });
});
```

- [x] **Step 2: Run API tests and verify RED**

Run: `npm test --workspace apps/api`

Expected: FAIL because `createApp` is missing.

- [x] **Step 3: Implement minimal API**

Create an Express app with:

- `GET /health`
- `GET /api/dashboard`
- `GET /api/leads`
- `GET /api/clients`
- `GET /api/projects`
- `GET /api/cold-targets`
- `GET /api/tasks`
- `GET /api/documents`
- `GET /api/content`

Use the database package sample data for the first implementation.

- [x] **Step 4: Run API tests and verify GREEN**

Run: `npm test --workspace apps/api`

Expected: PASS.

## Task 4: Web CRM Shell with TDD

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/tsconfig.node.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/index.html`
- Create: `apps/web/src/data/sample-crm.test.ts`
- Create: `apps/web/src/data/sample-crm.ts`
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/App.tsx`
- Create: `apps/web/src/styles.css`

- [x] **Step 1: Write failing frontend data tests**

```ts
import { describe, expect, it } from "vitest";
import { dashboardMetrics, leadRows } from "./sample-crm";

describe("sample CRM view model", () => {
  it("contains the approved KPI labels", () => {
    expect(dashboardMetrics.map((metric) => metric.label)).toEqual([
      "Hot leads",
      "Follow-up today",
      "Projects active",
      "Cold cadence",
      "Open tasks"
    ]);
  });

  it("marks the selected lead used by the detail panel", () => {
    expect(leadRows.find((lead) => lead.selected)?.id).toBe("L-2026-014");
  });
});
```

- [x] **Step 2: Run frontend tests and verify RED**

Run: `npm test --workspace apps/web`

Expected: FAIL because `sample-crm.ts` is missing.

- [x] **Step 3: Implement frontend data model**

Implement `dashboardMetrics`, `leadRows`, `selectedLead`, and `selectedLeadEvents` matching the approved mockup.

- [x] **Step 4: Run frontend tests and verify GREEN**

Run: `npm test --workspace apps/web`

Expected: PASS.

- [x] **Step 5: Implement React UI**

Create the CRM shell matching `docs/mockups/crm-v2-wireframe.html`, with:

- Left navigation.
- Header actions.
- KPI cards.
- Leads table.
- Selected lead detail panel.
- Related timeline.

- [x] **Step 6: Build frontend**

Run: `npm run build --workspace apps/web`

Expected: Vite production build succeeds.

## Task 5: Full Verification and Commit

**Files:**
- Modify all created files.

- [x] **Step 1: Run all tests**

Run: `npm test`

Expected: all workspace tests pass.

- [x] **Step 2: Run typecheck**

Run: `npm run typecheck`

Expected: all workspace typechecks pass.

- [x] **Step 3: Run build**

Run: `npm run build`

Expected: database, API, and web builds complete.

- [x] **Step 4: Check git status**

Run: `git status --short`

Expected: only intentional project files are changed.

- [x] **Step 5: Commit**

Run:

```powershell
git add .
git commit -m "Implement CRM v2 foundation"
```

Expected: commit succeeds.

## Self-Review

Spec coverage:

- Product direction: covered by Task 4 UI shell.
- Technology direction: covered by Task 1 workspace and Tasks 2-4 stack.
- Core domains: covered by Task 2 schema and seed data.
- L01/L02/L03/L04 MVP records: represented in seed data and UI/API foundation.
- Database as source of truth: schema and Prisma are the first durable model.
- Export engine and automation: deliberately out of this first slice; planned for later phases.

Placeholder scan:

- No TODO/TBD placeholders are required in this plan.

Scope:

- This plan implements a first vertical slice, not the whole product. It is intentionally bounded to foundation, domain model, API skeleton, and approved UI shell.

