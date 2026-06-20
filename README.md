# Joti — The Discipline Engine

> Of the student, by the student, for the student.

A mobile-first PWA for Indian exam aspirants (UPSC, SSC, NEET, State PCS).  
Turns syllabus + target date + daily commitment into a day-by-day journey with RPG mechanics — no AI, free infrastructure.

---

## Local Setup

### Prerequisites
- Node 18+
- Git

### 1. Clone & install

```bash
git clone <your-repo-url>
cd joti
npm install
```

### 2. Environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_RAZORPAY_KEY_ID=rzp_test_...
```

**Never commit `.env.local`** — it is gitignored.

### 3. Run

```bash
npm run dev
```

App runs at `http://localhost:5173`.

---

## Supabase Setup

### 1. Create a project

Go to [supabase.com](https://supabase.com) → New project.  
Copy the **Project URL** and **anon key** into `.env.local`.

### 2. Run migrations

In the Supabase dashboard → SQL Editor, run these files in order:

1. `database/migrations/001_schema.sql` — creates all tables, RLS, indexes
2. `database/migrations/002_seed.sql` — seeds 4 exams + 13 badges

Or use the CLI:

```bash
npx supabase db push
```

### 3. Generate TypeScript types (recommended after schema changes)

```bash
npx supabase gen types typescript --project-id <your-project-id> \
  > src/types/database.types.ts
```

---

## Google OAuth Setup

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → APIs & Services → Credentials.
2. Create an OAuth 2.0 Client ID (Web application).
3. Authorised redirect URI: `https://<your-supabase-project>.supabase.co/auth/v1/callback`
4. In Supabase → Authentication → Providers → Google, paste the Client ID and Secret.

---

## Email Magic Link Setup

Already enabled by default in Supabase Auth.  
Set **Site URL** in Supabase → Authentication → URL Configuration to your deployed URL (or `http://localhost:5173` for local).

---

## Razorpay Setup

1. Sign up at [razorpay.com](https://razorpay.com) (test mode is fine for development).
2. Get **Key ID** and **Key Secret** from Dashboard → Settings → API Keys.
3. Add to `.env.local`:
   ```
   VITE_RAZORPAY_KEY_ID=rzp_test_...
   ```
4. Add secrets to Supabase Edge Functions (Settings → Edge Functions → Secrets):
   ```
   RAZORPAY_KEY_ID=rzp_test_...
   RAZORPAY_KEY_SECRET=your_secret
   ```

---

## Deploy Edge Functions

```bash
npx supabase functions deploy daily-rollup
npx supabase functions deploy verify-payment
npx supabase functions deploy create-order
npx supabase functions deploy import-exam
```

Set the `import-exam` function's JWT verification to **disabled** and protect it with the service-role key check instead (already done in the function code).

---

## Deploy to Netlify / Vercel

### Netlify

1. Connect your GitHub repo in the Netlify dashboard.
2. Build command: `npm run build`  
   Publish directory: `dist`
3. Add environment variables (same as `.env.local`) in Site settings → Environment variables.
4. Add a `netlify.toml` redirect for SPA routing:

```toml
[[redirects]]
  from = "/*"
  to   = "/index.html"
  status = 200
```

### Vercel

1. Import the repo in Vercel.
2. Framework preset: **Vite**.
3. Add environment variables in Project Settings → Environment Variables.
4. Vercel handles SPA routing automatically.

---

## Adding Exam Content

### From the Supabase dashboard (no-code)

1. Go to Table Editor → **exams** → Insert row.
2. Then add rows to **subjects** (link to the exam's `id`).
3. Then add rows to **topics** (link to the subject's `id`).

Changes are live immediately — no redeploy needed.

### Via the Admin Import screen (bulk)

1. Navigate to `/admin` in the app (only your email sees it).
2. Paste a JSON payload in the text box and click **Import Exam**.

JSON format:

```json
{
  "name": "UPPSC PCS Prelims",
  "category": "STATE",
  "stage": "prelims",
  "exam_date": "2025-02-15",
  "subjects": [
    {
      "name": "General Studies",
      "weightage": 70,
      "topics": [
        { "name": "History of India", "est_minutes": 120 },
        { "name": "Indian Polity", "est_minutes": 90 }
      ]
    }
  ]
}
```

Valid `category` values: `UPSC`, `SSC`, `NEET`, `STATE`, `OTHER`  
Valid `stage` values: `prelims`, `mains`, `single`, `interview`

### Updating exam dates

Edit the `exam_date`, `application_start`, etc. columns directly in the Supabase dashboard.  
The countdown and plan generation pick up the new date on next app load.

---

## Architecture Notes

| Concern | Approach |
|---------|----------|
| Auth | Supabase Auth (Google OAuth + Email magic link). No phone OTP. |
| Server state | TanStack Query (all fetches). Loading + error states everywhere. |
| Motion | Framer Motion (spring physics). Lottie planned for flame animation. |
| Planner | Pure deterministic algorithm in `src/lib/planner.ts`. Zero AI. |
| Journey engine | `src/lib/journey.ts` + `useJourney` hook. Server-side roll-up via Edge Function. |
| Payments | Razorpay. Signature verified in `verify-payment` Edge Function. Client never marks itself paid. |
| Study honesty | Page Visibility API auto-pauses. Presence checks every 5 min split sessions into `verified` / `low_confidence`. Only verified minutes count toward day-clearing. |
| Offline | Vite PWA plugin + Workbox (NetworkFirst for Supabase). |
| Secrets | `.env.local` gitignored. Razorpay secret only in Edge Function secrets. |
