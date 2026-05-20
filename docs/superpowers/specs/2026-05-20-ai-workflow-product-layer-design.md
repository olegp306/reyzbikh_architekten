# AI Workflow Product Layer Design

Date: 2026-05-20
Status: Draft for phased implementation

## Goal

Add a visible product layer for AI-assisted CRM work: multilingual lead understanding, Telegram intake, client research, prompt-defined strategies/playbooks, and lightweight user feedback collection.

## Product Principles

- English is the default interface language. German and Russian are supported as UI locales.
- Client communication language is separate from UI language and belongs to the client/lead context.
- AI output must stay review-first. The system can draft, classify, suggest, and schedule, but sending client communication requires explicit approval until a later production readiness phase.
- Every automation must be visible in the UI as a playbook, strategy, task, activity, or feedback item.
- Original source material is preserved separately from AI interpretation.

## Layer 1: Language and Lead Intelligence

Leads and clients need fields for:

- `preferredLanguage`: the language normally used with the client.
- `detectedLanguage`: language inferred from incoming input.
- `replyLanguage`: language selected for the next response.
- `originalInput`: raw text from Telegram, email, support, or manual entry.
- `leadIntelligence`: structured AI summary of what is known.

`leadIntelligence` should include:

- `summary`
- `clientProfile`
- `requestUnderstanding`
- `knownFacts`
- `missingInformation`
- `risksOrFlags`
- `suggestedNextReply`
- `internalPromptNotes`

The first implementation can render this as a read-only panel with later manual editing.

## Layer 2: Telegram and OpenAI Intake

The first Telegram integration should use local polling rather than webhook delivery.

Reason:

- It is easier to test locally.
- It does not require ngrok or a public HTTPS endpoint.
- It can still use real Telegram messages and real OpenAI parsing.

Flow:

1. User sends a lead message to the Telegram bot.
2. Worker receives the message via polling.
3. OpenAI extracts a structured lead draft.
4. Worker creates or updates Client + Lead through the CRM API.
5. Bot replies with a short confirmation and what was captured.

Required environment variables:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_ALLOWED_CHAT_IDS`
- `TELEGRAM_POLL_INTERVAL_MS`
- `CRM_API_BASE_URL`

## Layer 3: Client and Lead Research

Research should start as assisted research, not autonomous scraping.

The UI should expose a `Research Lead` action that:

- uses existing CRM fields and provided public URLs;
- creates a research plan;
- summarizes available public context;
- proposes personalization hooks;
- records source links and confidence;
- drafts a response in the client language.

For privacy and reliability, LinkedIn/Facebook browsing should not be assumed unless a public URL is provided and the user explicitly runs research.

## Layer 4: Strategy and Playbooks

The system should expose workflow mechanics as visible playbooks.

Initial playbooks:

- Lead Intake
- KP Follow-up
- Cold Outreach
- Lead Research
- Client Strategy
- Product Feedback Intake

Each playbook should show:

- objective;
- trigger;
- steps;
- templates;
- required CRM data;
- generated outputs;
- safety mode.

Prompt-to-playbook should convert a natural-language instruction into a draft workflow:

- trigger;
- conditions;
- steps;
- message templates;
- schedule;
- stop conditions;
- approval requirements.

The first version should save drafts and tasks, not send messages automatically.

## Layer 5: Feedback and Product Signals

The CRM should make feedback submission frictionless.

Users can submit feedback from:

- in-app feedback button;
- Telegram/support intake later;
- email/support import later.

Feedback items should capture:

- source;
- user name/contact;
- app section;
- entity type/id;
- raw text;
- AI or manual summary;
- request type;
- priority;
- status;
- last user actions;
- related feedback ids.

The first implementation should add in-app capture and a Feedback Inbox. Later slices can add Telegram/support ingestion, AI triage, clustering, and implementation briefs.

## Implementation Order

1. Feedback Intake Foundation
2. Playbook Library Foundation
3. Language and Lead Intelligence Panel
4. Telegram + OpenAI Polling Intake
5. Research and Strategy Drafting
6. Scheduling and Safe Automation

This order keeps the system useful and visible before adding external secrets and irreversible communication actions.
