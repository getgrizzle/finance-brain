# Finance Brain + Time Tracking Dashboard

Internal tooling for Grizzle — an agency profitability dashboard and live time tracking viewer, both powered by ClickUp.

## Features

- **People Management** - Track team members across 4 types: In-House UK, In-House Remote (via Remote.com), Freelancer Hourly, Freelancer Fixed Scope
- **ClickUp Integration** - Sync workspace structure, projects, time entries, and freelancer costs from ClickUp
- **Client Financials** - Enter monthly revenue per client and view profitability
- **Fixed Costs** - Track monthly overheads (software, office, etc.)
- **Agency Dashboard** - Monthly P&L with revenue, costs, profit margins, utilization rates, and bench time
- **Exchange Rates** - Manual currency conversion rates (USD to GBP) per month
- **Time Tracking Dashboard** - Live view of how the team is spending time, broken down by role, client, and task type

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL)
- **Icons**: Lucide React
- **Integrations**: ClickUp API v2

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- A Supabase project
- A ClickUp workspace with API token

### 1. Clone and Install

```bash
git clone <repo-url>
cd finance-brain
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anon/public key
- `CLICKUP_API_TOKEN` - Your ClickUp personal access token (see below)
- `CLICKUP_WORKSPACE_ID` - Your ClickUp workspace/team ID (see below)
- `CLICKUP_TEAM_ID` - Same value as `CLICKUP_WORKSPACE_ID` — used by the Time Tracking Dashboard

### How to get a ClickUp Personal API Token

1. Log in to ClickUp and click your avatar (bottom-left) → **Settings**.
2. In the left nav, go to **Apps**.
3. Under **API Token**, click **Generate** (or copy your existing token).
4. Paste it as `CLICKUP_API_TOKEN` in `.env.local`.

> Keep this token secret — it grants full access to your ClickUp workspace.

### How to find your ClickUp Team ID

Your **Team ID** equals your **Workspace ID**.

1. Open any ClickUp URL while logged in:
   `https://app.clickup.com/14330021/...`
2. The number after `app.clickup.com/` is your Team ID.
3. Alternatively: **Settings → Integrations → API → Workspace ID**.

Set this as both `CLICKUP_TEAM_ID` and `CLICKUP_WORKSPACE_ID`.

### 3. Database Setup

Run the schema SQL in your Supabase SQL Editor:

1. Go to your Supabase Dashboard > SQL Editor
2. Open `supabase/schema.sql`
3. Run the entire script

This creates all tables, indexes, RLS policies, and triggers.

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Usage Workflow

### Initial Setup

1. **Add People** (`/people`) - Add all team members with their cost details and ClickUp User IDs
2. **Add Fixed Costs** (`/fixed-costs`) - Enter monthly overheads
3. **Set Exchange Rates** (`/exchange-rates`) - Set USD to GBP rate (default 0.79)

### Monthly Process

1. **Sync ClickUp** (`/sync`) - Test connection, then run sync for the month
2. **Enter Revenue** (`/revenue`) - Enter monthly retainer/revenue per client
3. **View Dashboard** (`/`) - Review P&L, utilization, and client profitability

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── people/          # People CRUD
│   │   ├── clients/         # Clients CRUD
│   │   ├── projects/        # Projects list
│   │   ├── fixed-costs/     # Fixed costs CRUD
│   │   ├── revenue/         # Monthly revenue upsert
│   │   ├── exchange-rates/  # Exchange rates
│   │   ├── clickup/
│   │   │   ├── test/        # Connection test
│   │   │   └── sync/        # Full data sync
│   │   └── dashboard/       # Dashboard aggregation
│   ├── people/              # People management page
│   ├── clients/             # Clients page
│   ├── projects/            # Projects page
│   ├── fixed-costs/         # Fixed costs page
│   ├── revenue/             # Revenue entry page
│   ├── exchange-rates/      # Exchange rates page
│   ├── sync/                # ClickUp sync page
│   └── page.tsx             # Dashboard
├── components/
│   ├── layout/
│   │   └── Sidebar.tsx
│   └── ui/
│       ├── Button.tsx
│       ├── Card.tsx
│       ├── Modal.tsx
│       ├── MonthPicker.tsx
│       └── StatusBadge.tsx
├── lib/
│   ├── calculations.ts      # Cost & P&L calculation logic
│   ├── clickup.ts           # ClickUp API client
│   └── supabase.ts          # Supabase client
└── types/
    └── database.ts          # TypeScript types
```

## Cost Calculation Logic

### Person Monthly Cost

- **In-House UK**: `(salary/12) + NI contribution + pension + benefits`
- **In-House Remote**: `(salary/12 * exchange_rate) + Remote.com fee + benefits`
- **Freelancer Hourly**: Billed per hour on time entries
- **Freelancer Fixed**: Cost comes from ClickUp "Freelancer Cost" field

### Hourly Rate

- In-house: `monthly_cost / 160 hours`
- Freelancer hourly: Direct hourly rate

### Agency P&L

```
Revenue (sum of client monthly revenue)
- Project Delivery Costs (time entries * hourly rates + fixed scope costs)
= Gross Profit
- People Costs (sum of all active in-house monthly costs)
- Fixed Costs (sum of all active fixed costs)
= Net Profit
```

### Utilization Rate

```
Billable Hours / Available Hours * 100
Available Hours = In-house headcount * 160
```

## ClickUp Integration

### Workspace Structure

```
Workspace → Space ("Delivery") → Folders (Clients) → Lists (Service Lines) → Tasks (Projects) → Subtasks (with time entries)
```

### Custom Fields Used

- **Project ID** (text) - Unique project identifier
- **Budget Month** (single select, YYYY_MM) - Which month to charge to
- **Freelancer Cost** (money, USD) - Fixed scope deliverable costs
- **Task Type** (dropdown) - "Task", "Milestone", or "Fixed Scope"

### Rate Limiting

The ClickUp API client includes a 650ms delay between requests to stay under the 100 requests/minute limit.

## Deployment (Vercel)

```bash
npm run build
```

Deploy to Vercel:
1. Push to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

Environment variables needed in Vercel:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `CLICKUP_API_TOKEN`
- `CLICKUP_WORKSPACE_ID`
- `CLICKUP_TEAM_ID`

---

## Time Tracking Dashboard

Navigate to `/time-tracking` (or **Time Tracking** in the sidebar).

### Views

| View | URL | Description |
|---|---|---|
| Hours by Person + Role | `/time-tracking/hours-by-person` | Stacked bar per team member, coloured by delivery role |
| Week-on-Week Trends | `/time-tracking/trends` | Stacked bar by week; toggle all-team or per-person |
| Hours by Client | `/time-tracking/hours-by-client` | Horizontal bar per client, segmented by team member; absolute / % toggle |
| Automatable vs Strategic | `/time-tracking/automatable` | Donut summary + weekly trend + per-person automatable task list |

### Global filters

- **Date range** — Last 7d / 30d / 90d presets or custom picker. Defaults to last 30 days.
- **Team member** — Multi-select to focus on specific people.

Filters are stored in the URL query string so links are shareable.

### Data

Data is fetched live from the ClickUp API on every page load — no database writes. Each time entry is enriched with the task's `⭐️ Client` and `⭐️ Delivery Role (drop down)` custom field values.

---

## Customising classification (`config.js`)

Edit **`config.js`** at the project root.

### `ROLE_CATEGORY`

Maps each ClickUp delivery role to a category used in charts:

```js
export const ROLE_CATEGORY = {
  "Account Manager": "delivery",
  "Strategist": "strategic",
  "Manager": "internal",
  // add / edit as needed
}
```

Valid categories: `delivery`, `strategic`, `internal`, `other`. Unmapped roles show as `"untagged"`.

### `AUTOMATABLE_KEYWORDS`

A task is classified as **automatable** if its name (lowercased) contains any listed string. All other tasks are **strategic**.

```js
export const AUTOMATABLE_KEYWORDS = [
  "ship draft", "check client feedback", "upload",
  // add more as needed
]
```
