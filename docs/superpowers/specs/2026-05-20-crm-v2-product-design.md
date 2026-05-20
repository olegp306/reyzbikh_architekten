# Reyzbikh Architekten CRM v2 Product Design

Date: 2026-05-20
Status: Draft approved for phased planning
Repository: `olegp306/reyzbikh_architekten`

## 1. Product Direction

Reyzbikh CRM v2 is a web-based operating system for an architecture office. The database is the source of truth. Excel, Word, PDF, Drive folder structures, and other files are generated outputs or imports, not the primary store.

The first approved UI direction is a dense, operational CRM interface:

- Left navigation by domain: Leads, Clients, Projects, Cold Targets, Activities, Tasks, Documents, Content, Price Table.
- Main workspace with KPI summary, table/list view, filters, and search.
- Right-side detail panel for editing the selected entity.
- Related records visible beside the entity: activities, tasks, documents, team, content, and project links.

Reference mockup:

`docs/mockups/crm-v2-wireframe.html`

## 2. Technology Direction

The project will be implemented as a new codebase. Existing Excel and document files are requirements/examples, not the target architecture.

Preferred stack:

- Frontend: TypeScript, React or React-compatible framework.
- Backend: Node.js, TypeScript.
- Data: relational database as primary store.
- Exports: generated Excel/Word/PDF/files from database data.
- Imports: existing CRM v1/v2 Excel and templates may be imported as seed/reference data.

The exact framework, database engine, ORM, deployment model, authentication provider, and background job system remain open for a separate architecture decision.

## 3. Core Domains

### Clients

People and companies: private clients, Bautraeger, partners, suppliers, authorities, and unknown contacts.

Important fields:

- Name, client type, language.
- WhatsApp, email, phone, address.
- Source, referrer, notes.
- Links to leads, projects, activities, documents, and tasks.

### Leads

Incoming or converted opportunities.

Important fields:

- Client, created date, temperature, request type, urgency.
- BGF, Wohnflaeche, project address, standard/non-standard flag.
- Status, raw input, missing data.
- KP document link/status, sent date, follow-up state, outcome.
- Optional project link after conversion.

### Projects

Signed architectural projects and their execution workspace.

Important fields:

- Client, lead, project name, project address, cadastral number.
- BGF, Wohnflaeche, project type, LPH scope.
- Bauvoranfrage, Denkmalschutz, Befreiung flags.
- Total net/gross, contract date, contract link.
- Milestone 1/2/3 statuses.
- Current phase, project status.
- Telegram group, WhatsApp chat, Drive folder, Hubstaff project, analysis link.
- Workspace readiness and team setup status.

### Price Table

Annual honorar table used for standard EFH LP1-4 pricing.

Important fields:

- BGF range.
- Approximate Wohnflaeche.
- LP1-3 net, LP4 net, total net, VAT, total gross.
- Year/version.

### Cold Targets

B2B outreach targets for Bautraeger cadence.

Important fields:

- Company, website, region, address.
- Contact person, role, email, phone, LinkedIn.
- Fit score, priority, research notes.
- Current touch, next action, last touch, last response.
- Outcome, next review date, archived letters.

### Activities

Universal timeline of factual interactions and system events.

Examples:

- Telegram message, WhatsApp, email, call, meeting.
- Document created/sent/signed.
- Payment event.
- Follow-up sent.
- Publication event.
- Manual note or system note.

### Tasks

Manual work and reminders.

Examples:

- Send KP.
- Review AI extraction.
- Follow up after 7/14/30 days.
- Classify Bautraeger response.
- Check payment.
- Collect documents.
- Create project workspace.
- Review content drafts.

### Documents

Generated and uploaded project documents.

Examples:

- Honorarangebot.
- Architektenvertrag.
- Honorartabelle.
- Invoice.
- Payment confirmation.
- Vollmacht.
- Unterlagenliste.
- Fragenkatalog.
- Project analysis.
- Meeting protocol.
- Bauantrag package.

### Project Team

Per-project operational roles.

Roles:

- Main architect.
- Draftsperson.
- Consultant.
- Informed.
- Assistant.
- Client owner.
- Bautraeger contact.
- Specialist.

### Content

Content factory cases and publications.

Important fields:

- Source type/link.
- Related client, lead, or project.
- Content type.
- Core idea, transcript, source language.
- Recommended channels.
- Missing materials.
- Per-channel status and links.

## 4. Workflow Scope

### L01 Lead Intake

Goal: convert chaotic incoming interest into a structured CRM lead, KP draft when appropriate, and follow-up.

MVP flow:

1. User creates lead manually in web UI.
2. User enters raw input and structured fields.
3. System evaluates standard pricing when enough BGF/project data exists.
4. User can generate or register a KP document.
5. User marks KP as sent.
6. System creates follow-up task.

Later automation:

- Telegram intake.
- Voice/PDF/photo parsing.
- AI extraction and missing-data questions.
- Calendar and Telegram reminders.

### L02 Bautraeger Cold Outreach

Goal: systematize cold outreach with a fixed cadence and outcomes.

MVP flow:

1. User manages Cold Targets in table/detail UI.
2. System shows next due cadence touches.
3. User logs sent email, LinkedIn request, call, or response.
4. System advances current touch and creates next task.
5. Interested target converts into Client + Lead.

Later automation:

- AI-generated persona hook.
- Draft email generation.
- Calendar reminders.
- Semi-automated weekly target selection.

### L03 Project Ecosystem

Goal: move from signed contract to operational project workspace.

MVP flow:

1. User converts won Lead into Project.
2. User fills links to Drive, Telegram, WhatsApp, Hubstaff, analysis.
3. User assigns Project Team roles.
4. System tracks workspace setup checklist as tasks.

Later automation:

- Create folder structures.
- Create Telegram groups/topics where technically feasible.
- Create Hubstaff project.
- File sorting from Telegram to Drive.

### L04 Content Factory

Goal: turn project/client/professional observations into content records and publication tasks.

MVP flow:

1. User creates Content case.
2. User stores transcript/core idea/recommended channels.
3. User tracks draft/review/scheduled/published statuses.
4. Publication events become Activities.

Later automation:

- Voice transcription.
- AI drafts per channel and language.
- PromoRepublic integration.
- Telegram direct publishing.

## 5. Implementation Phases

### Phase 0: Repository Foundation

Purpose: create a clean engineering base.

Deliverables:

- Project scaffold.
- TypeScript configuration.
- Formatting and linting.
- Basic test runner.
- Environment configuration pattern.
- README with local development instructions.
- Initial docs structure.

Exit criteria:

- New developer can install dependencies and run checks.
- CI or local verification commands exist.

### Phase 1: Data Model and Database

Purpose: create the source of truth.

Deliverables:

- Database schema for all core entities.
- Normalized status/type enums.
- Relationships and indexes.
- Migration system.
- Seed data from CRM v2 master where useful.
- Database validation rules for required fields and valid states.

Exit criteria:

- Migrations create a complete empty CRM database.
- Seed script loads sample/reference data.
- Entity relationships can be queried.

### Phase 2: Backend API

Purpose: expose CRM data through a typed backend.

Deliverables:

- Node.js + TypeScript API server.
- CRUD endpoints for Clients, Leads, Projects, Price Table, Cold Targets, Activities, Tasks, Documents, Project Team, Content.
- Filtering, sorting, pagination, and search.
- Basic validation and error responses.
- Typed API contract shared with frontend.

Exit criteria:

- API can create, read, update, list, and delete all MVP entities.
- Validation prevents invalid statuses and broken relationships.
- Automated API tests cover critical flows.

### Phase 3: Web CRM Shell and Tables

Purpose: make the database usable through a web interface.

Deliverables:

- React/TypeScript frontend shell.
- Left navigation.
- Entity list pages.
- Table view with filters/search/sort.
- Detail panel or detail page for editing records.
- KPI summary panels.
- Basic responsive behavior.

Exit criteria:

- User can manage all core entities through the browser.
- UI follows the approved dense operational direction.
- Loading, empty, error, and validation states exist.

### Phase 4: Cross-Entity Workflows

Purpose: make CRM useful beyond CRUD.

Deliverables:

- Convert Cold Target to Client + Lead.
- Convert won Lead to Project.
- Create follow-up tasks from lead status changes.
- Log activity from user actions.
- Show related records on entity detail views.
- Project setup checklist.

Exit criteria:

- L01/L02/L03 MVP flows work end to end inside the app.
- Important actions leave Activities and Tasks behind.

### Phase 5: Document and Export Engine

Purpose: generate working artifacts from database data.

Deliverables:

- Excel export for CRM tables.
- KP document generation from database + template.
- Contract data export or generation.
- Document registry and version tracking.
- PDF/Word generation decision documented.

Exit criteria:

- User can export selected data to Excel.
- User can generate/register KP and contract artifacts.
- Generated artifacts are linked back to Documents.

### Phase 6: Automation Layer

Purpose: add assistants around stable workflows.

Deliverables:

- Background jobs or task scheduler.
- Follow-up reminders.
- Cadence next-touch generation.
- Optional AI extraction/drafting interfaces.
- Optional Telegram integration design/prototype.

Exit criteria:

- The app can create due tasks automatically.
- Automation stays review-first: humans confirm prices, documents, outbound messages, and legal/financial decisions.

### Phase 7: Production Readiness

Purpose: make the system safe to run for real work.

Deliverables:

- Authentication and authorization.
- Backups.
- Audit logging.
- Deployment pipeline.
- Error monitoring.
- Data import/export safety checks.
- Security review for client/project data.

Exit criteria:

- The system can be used with real client data.
- Recovery path exists for accidental edits or data loss.

## 6. MVP Boundary

MVP should include:

- Database as source of truth.
- CRUD for all core entities.
- Web tables and edit forms.
- Relationship-aware detail views.
- Lead follow-up tasks.
- Cold target cadence tracking.
- Lead-to-project conversion.
- Document registry.
- Excel export.

MVP should not include:

- Fully automated Telegram bot.
- AI extraction from arbitrary files.
- Automatic legal/price decisions.
- Full PromoRepublic integration.
- Auto-created Telegram groups/topics.
- Full Drive/Hubstaff automation.

These belong after the core system is stable.

## 7. Design Notes

- Use dense operational UI, not a marketing dashboard.
- Tables are first-class. They need filters, sorting, fast editing, and saved views later.
- Detail panels should show related context without forcing the user to leave the table.
- Every automation should leave traceable Activities and Tasks.
- The app should preserve manual control over client communication, pricing, contracts, and legal/financial steps.

## 8. Open Decisions

These should be decided before implementation planning:

- Exact React framework.
- Exact backend framework.
- Database engine.
- ORM/query layer.
- Authentication approach.
- Deployment target.
- File storage strategy.
- Document generation approach.
- Whether the first UI should use side panel detail editing or full entity detail pages.

