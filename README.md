# Scorecard (TIPS) with sign-in, roles and 4 languages

React + TypeScript + Vite, with Supabase as database and authentication.

Roles:
- **admin**: creates teams and players, assigns roles and teams
- **coach**: reads and enters scores and notes for their own team only
- **tc** (technical committee): read-only, for assigned teams

Permissions are enforced in the database (row level security, see `scorecard_backend.sql`), not in the app.

Languages: English, Dutch, French and German. Each user picks one with the selector in the app (saved in the browser; the default follows the browser language). Strings live in `src/i18n.tsx`; to add a language, add a dictionary there and an entry in `LANGS`.

> This code was written without being built or run against a real Supabase project. Run `npm run build` first and complete the tests at the bottom before entering real data.

## 1. Set up Supabase
1. Create a project in an EU region (for example Frankfurt).
2. Run `scorecard_backend.sql` in the SQL editor.
3. Authentication > Providers > Email: turn **sign-ups off** (Allow new users to sign up). Magic link stays on.
4. Authentication > URL Configuration: set the Site URL and Redirect URLs to the address where you host the app.
5. Turn on MFA for your Supabase account.
6. Sign-in emails are sent by Supabase: edit the templates under Authentication > Email Templates if you want them in another language.

## 2. First admin
1. Invite yourself: Authentication > Users > Invite user.
2. Sign in once through the app (a profile is created automatically).
3. In the SQL editor: `update profiles set role = 'admin' where id = '<your user id>';`

## 3. Run locally
```
npm install
cp .env.example .env.local   # fill in URL and anon key
npm run dev
```
Use the **anon key** only. Never put the service_role key in the app or in git.

## 4. Deploy
`npm run build` creates `dist`. Host it on Netlify, Vercel or Cloudflare Pages and set the two VITE_ variables in the host's environment.

## 5. Use
- Admin: **Admin** tab: create teams, add first names, set roles, link users to teams.
- Invite new users in the Supabase dashboard; they then appear under Users in the Admin tab.
- Coaches and technical committee members pick their team after signing in and see the heatmap, spider diagrams and team average.

## Tests before going live
1. Coach A sees only team A's players and scores and cannot add a player.
2. Coach A can neither read nor write anything in team B.
3. A tc user reads the assigned teams, but entering a score is rejected.
4. A coach cannot change their own role.

## Privacy
First name and an optional initial only; no date of birth. Arrange a data processing agreement and the club's approval (GDPR). Enable two-step verification for admins.
