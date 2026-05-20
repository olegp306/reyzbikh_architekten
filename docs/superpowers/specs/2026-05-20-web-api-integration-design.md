# Web API Integration Design

Date: 2026-05-20
Status: Approved for implementation

## Goal

Connect the React CRM shell to the API foundation while preserving the current dense operational UI and keeping local development resilient when the API server is not running.

## Scope

This slice loads dashboard metrics and lead rows from the backend:

- `GET /api/dashboard`
- `GET /api/leads`

The existing static `sample-crm.ts` data remains the fallback and shape reference. The UI should render immediately with fallback data, then replace it with API data after a successful fetch.

## Architecture

`apps/web/src/data/api-crm.ts` owns API fetching and transformation from backend JSON into the existing CRM view-model shape. `App.tsx` stays mostly presentational: it starts with fallback data, calls the loader in `useEffect`, and renders a compact sync status in the header.

Vite will proxy `/api` to `http://127.0.0.1:4000` during local development so `npm run dev:api` and `npm run dev` work together without CORS ceremony.

## Testing

Node-based Vitest tests cover the transformation layer:

- API dashboard metric numbers become UI strings.
- API leads become table rows with human-readable request/status labels.
- The selected lead remains `L-2026-014` when available.

React rendering tests are intentionally deferred until a browser test setup is added.
