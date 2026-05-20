# Web API Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Load dashboard metrics and leads from the API in the React CRM shell while keeping static fallback data.

**Architecture:** Add an API transformation module in `apps/web/src/data/api-crm.ts`, test it with Vitest, then make `App.tsx` consume a `CrmViewModel` state initialized from `sample-crm.ts`.

**Tech Stack:** React, TypeScript, Vite, Vitest, browser fetch API.

---

## Task 1: RED View Model Tests

**Files:**
- Create: `apps/web/src/data/api-crm.test.ts`

- [x] **Step 1: Write failing tests for API transformation**

Cover dashboard metric conversion, lead row status labels, and selected lead selection.

- [x] **Step 2: Run web tests and verify RED**

Run: `npm test --workspace apps/web`

Expected: FAIL because `api-crm.ts` does not exist.

## Task 2: API View Model Module

**Files:**
- Create: `apps/web/src/data/api-crm.ts`

- [x] **Step 1: Implement API response types and transformation**

Export `createCrmViewModelFromApi()` and `loadCrmViewModel()`.

- [x] **Step 2: Run web tests and verify GREEN**

Run: `npm test --workspace apps/web`

Expected: PASS.

## Task 3: React Integration

**Files:**
- Modify: `apps/web/src/App.tsx`
- Modify: `apps/web/src/styles.css`
- Modify: `apps/web/vite.config.ts`

- [x] **Step 1: Add Vite API proxy**

Proxy `/api` to `http://127.0.0.1:4000`.

- [x] **Step 2: Load API-backed view model in App**

Initialize from sample data, then call `loadCrmViewModel()` in `useEffect`.

- [x] **Step 3: Add compact sync status styling**

Show whether the view is using fallback data, loaded API data, or failed API data.

## Task 4: Verification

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
