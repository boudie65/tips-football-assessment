# Scorekaart (TIPS) met inloggen en rollen

React + TypeScript + Vite, met Supabase als database en login.
Rollen: **admin** (teams, spelers, toewijzingen), **coach** (scores van eigen team invullen), **tc** (technische commissie, alleen lezen voor toegewezen teams).
De rechten worden afgedwongen in de database (row level security, zie `scorekaart_backend.sql`), niet in de app.

> Deze code is geschreven zonder dat hij tegen een echte Supabase-database is gedraaid of gebouwd. Draai eerst `npm run build` en doorloop de tests onderaan voordat je echte data invoert.

## 1. Supabase instellen
1. Maak een project in een EU-regio (bijvoorbeeld Frankfurt).
2. Draai `scorekaart_backend.sql` in de SQL-editor.
3. Authentication > Providers > Email: zet **registratie uit** (Allow new users to sign up). Magic link blijft aan.
4. Authentication > URL Configuration: vul bij Site URL en Redirect URLs het adres in waar je de app host.
5. Zet MFA aan op je Supabase-account.

## 2. Eerste admin
1. Nodig jezelf uit: Authentication > Users > Invite user.
2. Log één keer in via de app (er ontstaat automatisch een profiel).
3. Maak jezelf admin in de SQL-editor:
   `update profielen set rol = 'admin' where id = '<jouw user-id>';`

## 3. App lokaal draaien
```
npm install
cp .env.example .env.local   # vul URL en anon-sleutel in
npm run dev
```
Gebruik alleen de **anon-sleutel**. De service_role-sleutel hoort nooit in de app of in git.

## 4. Online zetten
`npm run build` maakt de map `dist`. Zet die op Netlify, Vercel of Cloudflare Pages en zet de twee VITE_-variabelen in de omgeving van de host.

## 5. Gebruiken
- Admin: tab **Beheer**: team aanmaken, voornamen toevoegen, gebruikers een rol geven en aan teams koppelen.
- Nieuwe gebruikers nodig je uit in het Supabase-dashboard; daarna verschijnen ze onder Gebruikers in Beheer.
- Coach en tc kiezen na het inloggen hun team en zien heatmap, spinnenweb en teamgemiddelde.

## Tests voor ingebruikname
1. Coach A ziet alleen spelers en scores van team A en kan geen speler toevoegen.
2. Coach A kan niets lezen of schrijven in team B.
3. Een tc-gebruiker leest toegewezen teams, maar scores invullen wordt geweigerd.
4. Een coach kan zijn eigen rol niet wijzigen.

## Privacy
Alleen voornaam en optioneel een initiaal; geen geboortedatum. Regel een verwerkersovereenkomst en akkoord van de club (AVG). Zet tweestapsverificatie aan voor admins.
