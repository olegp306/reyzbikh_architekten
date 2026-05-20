# API CRUD Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add writable CRUD endpoints for CRM v2 MVP resources using a seeded in-memory repository.

**Architecture:** Keep Express route wiring thin. Put mutable seed-backed data in `crm-store.ts`, resource metadata and validation in `crm-resources.ts`, and reusable response helpers in `http-errors.ts`.

**Tech Stack:** Node.js, TypeScript, Express, Vitest, Supertest.

---

## File Structure

- Modify `apps/api/src/app.test.ts`: add RED tests for CRUD and validation behavior.
- Create `apps/api/src/http-errors.ts`: shared JSON error helpers.
- Create `apps/api/src/crm-store.ts`: generic in-memory CRUD store seeded from database fixtures.
- Create `apps/api/src/crm-resources.ts`: resource definitions and validation rules.
- Modify `apps/api/src/app.ts`: wire generic resource routes and preserve dashboard/list behavior.

## Task 1: RED API CRUD Tests

**Files:**
- Modify: `apps/api/src/app.test.ts`

- [x] **Step 1: Add failing CRUD tests**

Add tests for creating clients, duplicate IDs, invalid lead status, invalid lead client relation, 404 reads, and task deletion.

- [x] **Step 2: Run API tests and verify RED**

Run: `npm test --workspace apps/api`

Expected: FAIL because the POST, PATCH, GET-by-id, and DELETE routes do not exist yet.

## Task 2: Store and Resource Validation

**Files:**
- Create: `apps/api/src/http-errors.ts`
- Create: `apps/api/src/crm-store.ts`
- Create: `apps/api/src/crm-resources.ts`

- [x] **Step 1: Implement JSON error helpers**

Create `createHttpError(status, code, message)` and `sendHttpError(response, error)`.

- [x] **Step 2: Implement seeded store**

Create a `createCrmStore()` function that copies seed arrays into per-resource `Map` instances and exposes `list`, `get`, `create`, `update`, `delete`, and `has` methods.

- [x] **Step 3: Implement resource definitions**

Define resources for `clients`, `leads`, `projects`, `cold-targets`, `tasks`, `documents`, and `content` with enum and relationship validation.

## Task 3: Express Route Wiring

**Files:**
- Modify: `apps/api/src/app.ts`

- [x] **Step 1: Wire generic CRUD routes**

Instantiate the store inside `createApp()` and register list, get, post, patch, and delete routes for each resource definition.

- [x] **Step 2: Preserve dashboard and lead client names**

Keep `/api/dashboard` and `/api/leads` behavior compatible with existing tests while reading from the mutable store.

- [x] **Step 3: Run API tests and verify GREEN**

Run: `npm test --workspace apps/api`

Expected: PASS.

## Task 4: Full Verification

**Files:**
- Modify all created files.

- [x] **Step 1: Run all tests**

Run: `npm test`

Expected: PASS.

- [x] **Step 2: Run typecheck**

Run: `npm run typecheck`

Expected: PASS.

- [x] **Step 3: Run build**

Run: `npm run build`

Expected: PASS.

- [x] **Step 4: Commit**

Run:

```powershell
git add docs/superpowers/specs/2026-05-20-api-crud-foundation-design.md docs/superpowers/plans/2026-05-20-api-crud-foundation.md apps/api/src
git commit -m "Implement API CRUD foundation"
```
