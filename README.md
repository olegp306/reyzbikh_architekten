# Reyzbikh Architekten CRM

Web CRM for Reyzbikh Architekten. The database is the source of truth; Excel, Word, PDF, and folder structures are generated artifacts or imports.

## Stack Direction

- Frontend: TypeScript + React.
- Backend: Node.js + TypeScript.
- Database: relational schema managed through Prisma.
- First implementation: monorepo with `apps/web`, `apps/api`, and `packages/database`.

## Local Development

```powershell
npm install
npm run db:generate
npm test
npm run dev:api
npm run dev
```

## Project Docs

- Product design: `docs/superpowers/specs/2026-05-20-crm-v2-product-design.md`
- Implementation plan: `docs/superpowers/plans/2026-05-20-crm-v2-foundation.md`
- UI mockup: `docs/mockups/crm-v2-wireframe.html`
