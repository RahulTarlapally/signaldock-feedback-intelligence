# SignalDock — Feedback Intelligence Hub (Cloudflare Workers)

SignalDock is a prototype built on the **Cloudflare Developer Platform** to help Product Managers aggregate, analyze, and prioritize customer feedback coming from multiple channels.

It demonstrates how a PM can rapidly prototype, deploy, and critique a real system using Cloudflare Workers and related products.

---

## What SignalDock Does

* Ingests feedback from multiple sources
* Stores raw feedback in a structured SQL database
* Uses AI to extract:

  * Sentiment (positive / neutral / negative)
  * Urgency score (0–100)
  * Theme/category
  * Concise, PM-ready summary
* Runs batch analysis using durable workflows
* Provides a lightweight dashboard to:

  * View overall feedback health
  * Identify top themes
  * Surface high-urgency feedback quickly

---

## Cloudflare Products Used

* **Cloudflare Workers**
  Hosts the API layer and dashboard UI at the edge.

* **D1 Database**
  Stores raw feedback, AI insights, and daily theme rollups using SQL.

* **Cloudflare Workflows**
  Orchestrates multi-step, stateful batch processing of feedback.

* **Workers AI**
  Performs sentiment analysis, urgency scoring, theme extraction, and summarization.

---

## High-Level Architecture

1. Feedback is ingested via a Worker endpoint and stored in D1 with status `NEW`.
2. A Cloudflare Workflow batches new feedback entries.
3. Each entry is enriched using Workers AI.
4. Structured insights are written back to D1 and marked `PROCESSED`.
5. The Worker serves APIs and a dashboard for Product Managers.

---

## Repository Structure

```
signaldock/
├─ apps/
│  └─ worker/
│     ├─ src/
│     │  ├─ index.ts                 # Worker entry (routes + UI)
│     │  ├─ env.d.ts                 # Env typings for bindings
│     │  ├─ routes/
│     │  │  ├─ ingest.ts             # POST /api/ingest
│     │  │  ├─ insights.ts           # GET /api/insights/*
│     │  │  ├─ admin.ts              # POST /api/admin/run-workflow
│     │  ├─ services/
│     │  │  ├─ feedbackRepo.ts       # D1 queries
│     │  │  ├─ aiEnricher.ts         # Workers AI calls
│     │  │  ├─ themeAggregator.ts    # SQL-driven aggregation helpers
│     │  ├─ ui/
│     │  │  ├─ dashboard.html        # Minimal HTML shell
│     │  │  ├─ dashboard.js          # Fetches insights APIs
│     │  │  └─ styles.css
│     │  ├─ lib/
│     │  │  ├─ validate.ts           # Input validation
│     │  │  ├─ logger.ts             # Structured logs
│     │  │  └─ errors.ts             # Typed API errors
│     │  └─ workflows/
│     │     └─ analyzeFeedback.ts    # Workflow definition
│     ├─ migrations/
│     │  ├─ 0001_init.sql            # Core schema
│     │  └─ 0002_indexes.sql         # Performance indexes
│     ├─ wrangler.toml
│     ├─ package.json
│     └─ tsconfig.json
├─ docs/
│  ├─ ARCHITECTURE.md                # System design + Mermaid diagram
│  ├─ FRICTION_LOG.md                # Cloudflare product insights
│  └─ PROMPTS.md                     # Vibe-coding context
├─ .gitignore
├─ README.md
└─ LICENSE
```

This structure intentionally mirrors **production Cloudflare Workers projects**, with clear separation between routing, business logic, workflows, and infrastructure concerns.

---

## Running Locally

### Prerequisites

* Node.js 18+
* Cloudflare account
* Wrangler CLI installed

### Install dependencies

```
cd apps/worker
npm install
```

### Create D1 database and run migrations

```
wrangler d1 create signaldock-db
# Copy database_id into wrangler.toml

wrangler d1 migrations apply DB --local
wrangler d1 migrations apply DB
```

### Start local development

```
npm run dev
```

---

## Deployment

Deploy to Cloudflare Workers:

```
npm run deploy
```

Your app will be live at:

```
https://signaldock.<your-account>.workers.dev
```

---

## Key Endpoints

* **Dashboard**
  `GET /`

* **Health Check**
  `GET /health`

* **Ingest Feedback**
  `POST /api/ingest`

* **Insights Summary**
  `GET /api/insights/summary?days=7`

* **Top Themes**
  `GET /api/insights/themes?days=7`

* **Urgent Feedback Queue**
  `GET /api/insights/urgent?limit=20`

* **Trigger Workflow (Admin)**
  `POST /api/admin/run-workflow`
  Header: `x-admin-token`

---

## Admin Token

The workflow trigger endpoint is protected.

### Local development (`.dev.vars`)

```
ADMIN_TOKEN=change-me
```

### Production

Set `ADMIN_TOKEN` as a **secret** in the Cloudflare dashboard.