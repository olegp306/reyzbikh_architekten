# Telegram and OpenAI Local Setup

This note prepares the local CRM for the first Telegram + AI intake slice. It does not store real secrets in the repository.

## Current Runnable Pieces

- API server: `npm run dev:api`
- Web app: `npm run dev --workspace apps/web`
- Telegram worker, one polling pass: `npm run worker:telegram --workspace apps/api`
- API base URL: `http://127.0.0.1:4100`
- Web dev URL: Vite usually starts on `http://127.0.0.1:5173` or the next free port.

The API already exposes:

- `GET /api/leads`
- `POST /api/leads`
- `GET /api/leads/:id`
- `GET /api/leads/:id/related`
- `POST /api/activities`
- `POST /api/tasks`
- `GET /api/playbooks`
- `GET /api/feedback-items`
- `POST /api/feedback-items`

## Environment

Create a local `.env` from `.env.example` and fill only local/private values:

```env
API_PORT=4100
CRM_API_BASE_URL="http://127.0.0.1:4100"

OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-4o-mini"

TELEGRAM_BOT_TOKEN="123456:telegram-token"
TELEGRAM_ALLOWED_CHAT_IDS="123456789,987654321"
TELEGRAM_POLL_INTERVAL_MS=2500
```

`TELEGRAM_ALLOWED_CHAT_IDS` is a comma-separated allowlist. The intake worker should ignore messages from chats outside this list.

## Telegram Bot Preparation

1. Create a bot in BotFather.
2. Put the token into `TELEGRAM_BOT_TOKEN`.
3. Send a test message to the bot from the account or group you want to allow.
4. Copy the chat id into `TELEGRAM_ALLOWED_CHAT_IDS`.

## First Test Case

Target behavior for the next implementation slice:

1. Telegram message arrives with an architecture lead request.
2. Worker calls OpenAI with a strict extraction prompt.
3. Worker creates CRM client and lead records in `review_required` mode.
4. The CRM stores:
   - original raw input,
   - preferred, detected, and reply language,
   - extracted important facts,
   - missing-data checklist,
   - suggested response prompt,
   - lead intelligence summary.
5. Worker creates a `Telegram lead intake` activity and a `Review Telegram lead draft` task.
6. UI shows the result in Lead Intelligence, Activities, and Tasks.

Run the local test:

```powershell
npm run dev:api
npm run worker:telegram --workspace apps/api
```

The worker currently performs one polling pass per command. Re-run it after sending a new Telegram message, or wrap it in a local loop while testing.

Expected confirmation in Telegram:

```text
Lead draft L-TG-... created for review with review task TASK-L-TG-.... Safety mode: review_required.
```

After the command finishes, open the CRM Lead detail view and check:

- the selected lead has the raw Telegram text under `Original input`;
- the `Lead intelligence` panel has language chips and a suggested next reply;
- the Activities tab includes `Telegram lead intake`;
- the Tasks queue includes `Review Telegram lead draft`.

## Safety Rules

- Never auto-send client-facing messages in the first slice.
- Store raw input next to extracted facts for audit.
- Keep all outbound text in `review_required` mode until a human confirms.
- Log ignored Telegram chats without storing their message body.
