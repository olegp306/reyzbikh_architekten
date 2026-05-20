# API CRUD Foundation Design

Date: 2026-05-20
Status: Approved for implementation

## Goal

Build the first writable API foundation for CRM v2. The API should move beyond read-only sample lists and expose predictable CRUD behavior for the core MVP entities while staying lightweight enough to run without a local database during early UI work.

## Scope

This slice covers JSON CRUD endpoints for:

- clients
- leads
- projects
- cold targets
- tasks
- documents
- content cases

The implementation uses an in-memory repository seeded from `@reyzbikh/database` sample data. Prisma remains the durable schema direction, but this slice deliberately avoids runtime database setup so frontend and API contracts can move quickly.

## API Shape

Each resource exposes:

- `GET /api/<resource>`: list records.
- `GET /api/<resource>/:id`: read one record.
- `POST /api/<resource>`: create one record.
- `PATCH /api/<resource>/:id`: update one record.
- `DELETE /api/<resource>/:id`: delete one record.

Responses use:

- list: `{ "items": [...] }`
- item: `{ "item": {...} }`
- error: `{ "error": { "code": "...", "message": "..." } }`

## Validation

Validation is intentionally narrow and explicit:

- required IDs must be present on create;
- duplicate IDs are rejected;
- missing records return 404;
- invalid enum statuses are rejected for writable resources where enum arrays already exist;
- relationship fields such as `clientId`, `leadId`, and `projectId` must point to existing records when supplied.

This is not a full domain validation layer yet. It is the API guardrail needed for Phase 2 and frontend forms.

## Architecture

`apps/api/src/crm-store.ts` owns the in-memory data and generic CRUD operations. `apps/api/src/crm-resources.ts` defines resource configuration, route names, ID fields, enum validation, and relationship checks. `apps/api/src/app.ts` wires Express routes from those resource definitions.

This keeps route plumbing small and makes future Prisma-backed repositories easier: Express should depend on a repository-shaped interface, not on seed arrays directly.

## Testing

API tests cover representative behavior rather than every resource permutation:

- existing health and lead list behavior stays intact;
- creating a client succeeds and appears in later reads;
- duplicate create fails with 409;
- updating a lead validates statuses;
- creating a lead validates `clientId`;
- missing records return 404;
- deleting a task removes it from later reads.

Full per-entity validation can expand in later phases as forms and workflows harden.
