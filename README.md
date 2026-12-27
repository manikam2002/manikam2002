# Maniks View Links

A simple, clean, mobile-responsive link-sharing website built with React, Vite, plain CSS, and Supabase, ready to deploy on Vercel free tier.

## Features

- **Public website (`/`)**: Plain white background, vertical link list, bold title above each blue clickable URL, thin grey separators, opens links in a new tab, one-click Copy button, newest links on top, and automatic updates when links change. No login required for visitors.
- **Admin panel (`/admin`)**: Email/password owner login (no public signup), simple Add Link form (Title + URL), inline Edit, Delete with confirmation, Move Up / Move Down reordering, and Log Out.
- **Security**: Supabase Auth + Row Level Security (RLS). Public visitors can read only. Insert, update, and delete are restricted to a single authorized admin User UID. Only `http://` and `https://` URLs are allowed (validated in both frontend and database). No secret keys or passwords in frontend code.

## Project Structure

```text
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
├── .env.example
├── supabase/
│   └── schema.sql
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── styles.css
│   ├── lib/
│   │   ├── supabase.js
│   │   ├── urls.js
│   │   ├── links.js
│   │   ├── linksApi.js
│   │   └── clipboard.js
│   ├── pages/
│   │   ├── PublicLinksPage.jsx
│   │   └── AdminPage.jsx
│   └── components/
│       ├── AdminLoginForm.jsx
│       ├── LinkForm.jsx
│       └── AdminLinkRow.jsx
└── tests/
    └── validation-and-ordering.test.js
```

## Step 1: Set Up Supabase (Free Tier)

1. Go to [https://supabase.com](https://supabase.com) and create a new free project.
2. Wait for the database to finish provisioning.

## Step 2: Disable Public Registration

1. Open your Supabase project dashboard.
2. Go to **Authentication** → **Sign In / Providers** → **Email** (or **Authentication** → **Providers** → **Email** depending on dashboard version).
3. Turn **OFF** **"Allow new users to sign up"** (or disable user signups under Authentication → Settings if shown there).
4. Save changes.

## Step 3: Create the Single Admin Account

1. Go to **Authentication** → **Users**.
2. Click **Add user** → **Create new user**.
3. Enter your admin **Email** and a strong **Password**.
4. Check **Auto Confirm User** and click **Create user**.
5. In the Users table, copy your new user's **User UID** (a UUID like `123e4567-e89b-12d3-a456-426614174000`).

## Step 4: Create the Table, Constraints, and RLS Policies

1. Open [`supabase/schema.sql`](supabase/schema.sql).
2. Use Find & Replace to replace **every occurrence** of `00000000-0000-0000-0000-000000000000` (all 4 policy checks across `insert`, `update`, and `delete`) with your real **User UID** copied in Step 3.
3. In the Supabase dashboard, go to **SQL Editor** → **New query**.
4. Paste the updated contents of `supabase/schema.sql` and click **Run**.

What this SQL configures:
- Creates `public.links` with `id`, `title`, `url`, `sort_order`, `created_at`, and `updated_at`.
- Enforces `http://` / `https://` URLs and length limits at the database level.
- Revokes write grants from `anon`.
- Enables **Row Level Security (RLS)**:
  - Anyone can `SELECT` (read) links.
  - Only your exact `auth.uid()` can `INSERT`, `UPDATE`, or `DELETE` links.
- Adds `public.links` to `supabase_realtime` so open public tabs update automatically when you make changes.

## Step 5: Configure Environment Variables Locally

1. In Supabase, go to **Project Settings** → **API** (or **API Keys**).
2. Copy:
   - **Project URL**
   - **anon / public** key (or publishable client key)
   - **Never** copy or use the `service_role` / secret key in frontend code.
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   On Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Fill in `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
   ```

## Step 6: Run & Test Locally

```bash
npm install
npm test
npm run dev
```

- Visit `http://localhost:5173` for the public website.
- Visit `http://localhost:5173/admin` for the admin panel.
- Log in with the admin email and password you created in Step 3.
- Add a link, confirm it appears at the top on `/`, test Copy, open in a new tab, Edit, Move Up / Move Down, Delete, and Log Out.

To build for production:

```bash
npm run build
npm run preview
```

## Step 7: Deploy on Vercel (Free Tier)

1. Push this project folder to a GitHub repository (make sure `.env` is **not** committed — it is already in `.gitignore`).
2. Go to [https://vercel.com](https://vercel.com) and click **Add New...** → **Project**.
3. Import your GitHub repository.
4. Confirm the build settings (auto-detected):
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Expand **Environment Variables** and add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon/public key
6. Click **Deploy**.
7. `vercel.json` is already included so refreshing or visiting `/admin` directly works properly.

## Troubleshooting

- **"Permission denied" in `/admin` when adding/editing/deleting:** Check that the User UID in your Supabase RLS policies (`supabase/schema.sql`) matches the exact UID of the account you signed in with.
- **Public page shows "This site is not connected to Supabase yet":** Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env` (locally) or in Vercel Environment Variables (and redeploy after adding them).
- **Public page doesn't live-update immediately across tabs:** Ensure the `supabase_realtime` publication block in `supabase/schema.sql` ran without error (in Supabase Dashboard → **Database** → **Publications** → `supabase_realtime`, verify `links` is enabled). The page also refreshes automatically whenever a tab regains focus.
