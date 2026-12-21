# Cardfolio

A public game design portfolio built with Next.js and Supabase.

## 1. Prerequisites
- Node.js 20+
- A Supabase project with the `games`, `cards`, and `card_versions` tables
- A public Storage bucket named `card-images`

## 2. Local configuration
Copy `.env.example` to `.env.local` and enter the project's URL and public publishable (or legacy anon) key. Never use a secret or service_role key here.

```bash
npm install
npm run dev
```

## 3. Administrator access
The `/admin` page uses Supabase email/password authentication. Create your administrator under Authentication > Users, then assign the admin role in the SQL Editor:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'YOUR_EMAIL';
```

Apply `supabase/security.sql` once if the policies do not already exist. Run `supabase/table-permissions.sql` in the SQL Editor to expose these three tables to the Data API under the existing RLS policies. Public users can read portfolio data; only authenticated sessions with `app_metadata.role = admin` may change it. After changing the role, sign out and back in to obtain a new session.

## 4. Deployment
Import the GitHub repository into Vercel and configure the two variables listed in `.env.example`.

Never commit passwords, private API keys, or `.env.local` to GitHub.
