# FlerDB audit

Date: 2026-12-30. Branch: `main`. Sections 1 to 5 describe the platform **before** the fixes; file names and line numbers refer to commit `e2ac031`.

## Status after the fixes

The fixes are in the code and in `supabase/deploy/`. **The live site and database are unchanged until [DEPLOY.md](DEPLOY.md) is followed, so C2 is still open on live. C1 and C3 were closed on 2026-12-30 and checked.**

| Items | Status |
|---|---|
| C1 | **Closed on live** |
| C2 | Confirmed on live: every account can read companies and member emails. Fixed in scripts. **Not applied to live** |
| C3 | Found later, from the live inventory. Any signed-in account can set its own `profiles.role` to `superadmin`. **Closed on live** with `0b_close_role_hole.sql` |
| H1 to H9 | Fixed. H4: a production build was searched and holds no member email |
| M1 to M17, M19 | Fixed. Home opens in about 1 s, `npm audit` reports 0 |
| M18 | Partly open. The original tables were made in the dashboard. A schema export from live is needed to rebuild from the repo |
| L1 to L11 | Fixed |

| Test | Result |
|---|---|
| Migration, access and API tests (`npm test`), on a copy of the live schema | 21 of 21 |
| Screens and popups at 360, 390, 768 and 1440 px | 47 per width: no overflow, unlabelled control or console error |
| User journeys at 390, 768 and 1440 px | 29 of 29 each |

The API tests use a small stand-in for the Supabase API, running the real scripts and rules in a local Postgres. Google sign-in, live updates, Safari and physical phones were not tested. Screenshots: `audit/screenshots/after/`.

> Do not push this file to a public repository before C1 is fixed. It describes an open data leak.

## 1. How it was tested

| Area | Method | Limit |
|---|---|---|
| Code | Read every source, config and migration file | None |
| Live database | Signed-out, read-only requests, recording counts and column names | Policies, triggers and storage could not be read: the Supabase connector has no permission on this project |
| Database logic | Repo migrations replayed in a temporary local Postgres | Base tables were rebuilt from the TypeScript types, so live may differ |
| Screens | Real build in Chromium at 360, 390, 768 and 1440 px, against a fake backend with invented data | Google sign-in itself was not exercised. No physical phone or Safari |

Screenshots: `audit/screenshots/`. The `s*.jpg` files are overview sheets. All people and companies in them are invented.

Skills used: `postgres-best-practices`, `webapp-testing`, `security-audit`, `auth-implementation-patterns`, `broken-authentication`, `idor-testing`, `database-migration`, `wcag-audit-patterns`, `e2e-testing`, `ui-visual-validator`. `web-design-guidelines` was loaded, but its online rule list was not fetched.

## 2. Platform map

**Stack:** React 19, Vite, Tailwind, Supabase, hosted as a static site (Vercel config). No server code, Edge Functions, RPC calls or file storage are used by the app.

**Sign-in:** Google only in the interface. The browser compares the email with a list in the code, then creates a profile.

**Environment:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (README names `VITE_SUPABASE_ANON_KEY`; both work). `.env` is ignored now but was committed in the past; its old contents were not checked.

### Tables

| Table | Purpose | Links | Visible signed out |
|---|---|---|---|
| `profiles` | Members, team, points | `id` = login user | No |
| `events` | 6 events | | Yes, 6 |
| `companies` | Sponsor contacts | event, assigned user | No |
| `logistics` | Hotels, goodies, food, passages, venues | assigned user, **no event** | **Yes, 79, with contact and notes** |
| `activities` | One row per contact action, drives points | user, source row (no foreign key) | **Yes, 1,095** |
| `user_rankings` (view) | Leaderboard | profiles, activities | **Yes, 92 names and emails** |

Database functions in the repo: points per method, activity creation from companies and logistics, points added or removed when activities change.

### Roles

| Role | Decided by | Extra access |
|---|---|---|
| Member | 102 unique emails in code (108 entries, 6 duplicates) | Edit and delete own records (interface rule) |
| Secretary | 9 emails in code | `/secretary` |
| Super admin | 1 email in code | `/super-admin`, edit and delete everything |

**Where emails are hardcoded:** `src/lib/constants.ts:1` (allowed), `:114` (admin), `:116` (secretaries). Used in `App.tsx`, `Sidebar.tsx`, `Database.tsx`, `Landing.tsx`. One more in `mockData.ts`.

### Pages and controls

| Page | Controls and boxes |
|---|---|
| `/` | Google sign-in, error box |
| All pages | Sidebar, phone menu, bottom bar, search (Ctrl+K), Alt+1 to 5, bell (Daily Wisdom box), Logout |
| `/home` | Search button, Add Lead, 3 counters, event cards, activity stream |
| `/events` | Event cards |
| `/events/:id/dossier` | Tabs: Overview, Sponsoring (4 status filters, search, 3 dropdowns, reset, paging, add), Logistics (6 type filters, add), Documents (copy letter, copy email, download logo), Stats |
| `/teams`, `/teams/:id/report` | Team cards, Contact Report form |
| `/teams/logistics`, `/add` | 3 status filters, 5 type filters, search, add form |
| `/teams/sponsoring`, `/:eventId`, `/add` | Event cards, 4 status filters, search, add form |
| `/database`, `/database/add` | 5 tabs, search, paging, Filters box, Edit box, Delete box, add form |
| `/profile` | Edit form, badges |
| `/secretary` | Sync, CSV export, Write PV box and print, search, team filter, sorting, member detail box, mail links |
| `/super-admin` | Live Sync, Export, Broadcast, search, team filter, Audit Log box, Permissions box |

## 3. Problems

Status: **Tested** = reproduced. **Code** = clear from the code. **Check** = depends on live settings I could not read.

### Critical

**C1. Anyone on the internet can read member and logistics data. Tested on live.**
The public key, which is in the website's JavaScript, returns 92 member names and emails (`user_rankings`), 79 logistics rows including contact and notes, and 1,095 activities. The view bypasses the protection on `profiles`.
*Reproduce:* `GET <supabase-url>/rest/v1/user_rankings?select=*` with only the public `apikey` header.

**C2. The email list is enforced only in the browser. Code / Check.**
`App.tsx:82` is the only email check. Supabase allows new sign-ups and email/password accounts (confirmed in the public auth settings). An outsider could create an account through the API and skip the check. What they could then read or change depends on the live policies.
*Reproduce (test project only):* sign up through the auth API with an unlisted email, then query `companies`.

### High

**H1. The "Add Lead" form does not save. Tested.** `/database/add` shows "Companies Added Successfully" and sends nothing. `DatabaseForm.tsx:46`. *Reproduce:* Home > Add Lead > fill > Save Record.

**H2. Contact Report does not save. Tested.** `/teams/:id/report` returns to Teams and discards the text. `TeamReport.tsx:29`. *Reproduce:* open `/teams/1/report`, fill, submit.

**H3. Script injection through a member's name. Tested.** A profile name containing HTML runs as code when a secretary prints a PV, and can read the secretary's login session. `Secretary.tsx:311`. *Reproduce:* set a top-5 member's name to `<svg onload="document.title='RAN'">`, then Write PV > Print.

**H4. All 102 allowed emails, plus the admin and secretary identities, are in the public JavaScript. Tested.** *Reproduce:* search the built files for `@g.enp.edu.dz`.

**H5. Records past 1,000 are silently missing. Tested.** Supabase returns at most 1,000 rows by default. With 1,095 activities, Secretary totals showed 200 per method instead of 219. The Database page showed 1,000 of 1,015. Live already has 1,095 activities.

**H6. Points can be inflated. Tested locally.** Switching one contact between email and outing five times turned 3 points into 68. Reassigning a contact leaves the old owner's points and adds points to the new one. *Reproduce:* edit a contact's method repeatedly.

**H7. Phone users cannot log out. Tested at 360 and 390 px.** The button is hidden and the phone menu has none. `DashboardLayout.tsx:234`.

**H8. Pages are wider than the phone screen. Tested.** Content and popups are cut off. The main cause is a missing `min-w-0` on the main area, `DashboardLayout.tsx:162`.

| Page | Width on a 360 px screen | On 768 px |
|---|---|---|
| Dossier, Sponsoring tab | 781 | 871 |
| Logistics | 598 | fits |
| Dossier, other tabs | 537 to 546 | fits |
| Sponsoring event | 537 | fits |
| Database | 454 | fits |
| Secretary | 447 | 1,149 |

On phones the dossier Stats tab sits off-screen, and the Filters, Edit, Delete, PV and member boxes are cut off.

**H9. Edit and Delete are invisible on tablets. Tested at 768 px.** They appear only on mouse hover. `Database.tsx:324`, `:376`.

### Medium

| ID | Problem | Status |
|---|---|---|
| M1 | Every page load waits about 3 seconds. The sign-in listener calls Supabase from inside itself and blocks until a 3 s timeout. `App.tsx:214` | Tested, 3.6 to 3.9 s |
| M2 | Editing a contact to "Unassigned" sends an empty id, which Postgres rejects. `Database.tsx:157` | Tested |
| M3 | "Add Partner Contract" always goes to event 1. `EventDossier.tsx:503` | Tested from event 3 |
| M4 | Adding a company from an event does not preselect the event, and saves it with no event. `SponsoringForm.tsx:12` | Tested |
| M5 | Every event shows all logistics, because logistics has no event. | Tested, 79 on both events checked |
| M6 | The Goodies filter in Logistics finds nothing (`goodie` vs `goodies`), and Passage has no filter. `LogisticsDashboard.tsx:142` | Tested, 0 of 15 |
| M7 | Logistics form has no status field, so all entries become "available". | Tested |
| M8 | "Funds Raised" is invented: signed contracts x 150,000 DA. `EventDossier.tsx:320` | Code |
| M9 | "Scheduled" date is the date the row was created. `EventDossier.tsx:66` | Code |
| M10 | Event banner text is unreadable: white on near-white for AEC, Polymaze, Charity, STEPS. | Tested on AEC |
| M11 | Team counts ignore members in "both". `Teams.tsx:32` | Tested, 23 instead of 46 |
| M12 | Team Size asks for a `role` column missing from the types, and is capped at 5. `EventDossier.tsx:119` | Check |
| M13 | Load errors are hidden: failed lists look empty. | Code |
| M14 | Profile accepts a blank name and any text as a phone number. | Tested |
| M15 | CSV exports break on commas and `#`, and allow spreadsheet formulas. "Export DB" exports only members, not contacts. | Code / Tested |
| M16 | Broadcast puts every email in "To", exposing addresses, and may exceed mail link limits. `SuperAdmin.tsx:218` | Code |
| M17 | 23 dependency warnings (2 critical, 14 high), mostly development tools. Vite is the main one. | Tested |
| M18 | Migrations are not a full schema: base tables and policies are missing, and one file switches point triggers off. The database cannot be rebuilt from the repo. | Code |
| M19 | Accessibility: unlabelled icon buttons and form fields, cards not reachable by keyboard, popups without dialog roles. The Filters and Edit boxes ignore Escape. | Tested |

### Low

| ID | Problem |
|---|---|
| L1 | Text errors: "Database Database", "Add New Companie", "Team Team", "ACCESS CONTROL TeamS", audit log shows the method as "Team" |
| L2 | Fake "+8 active" avatars on every event card |
| L3 | GALA, STEPS, MasterClass and Charity texts are placeholders or hardcoded in code (`rahi fl drive`, `mzl`) |
| L4 | Sidebar shows Alt+S and Alt+A shortcuts that do not exist. Alt+4 opens Teams, not Logistics |
| L5 | "Signed" is missing from both company add forms |
| L6 | Very small text (7 to 10 px) and many touch targets under 44 px |
| L7 | 16 debug messages in the console, including the user's email |
| L8 | Unused code: `Landing`, `Chat` (empty), `RankingLeaderboard`, `mockData`, `App.css` |
| L9 | 94 lint errors, 77 of them untyped `any`. Animation classes are used but never defined |
| L10 | Google icon loads from another website |
| L11 | README describes tables that do not exist and lists 2 of 7 migrations |

**Working:** build and type check, unlisted email refused in the interface, members redirected away from Secretary and Admin pages, search, paging, tabs, delete confirmation, wisdom and search boxes.

## 4. Database plan (needs approval)

### New tables

| Table | Contents |
|---|---|
| `seasons` | Year, name, status (`active` or `read_only`), default season |
| `members` | Email (unique, lowercase), linked login, role (`member`, `secretary`, `admin`), disabled flag |
| `member_seasons` | Which member can open which season, and their team that season |
| `access_log` | Who changed whose access, and when |

### Changes to existing tables

- Add required `season_id` to `events`, `companies`, `logistics`, `activities`. All existing rows become 2026.
- Add optional `event_id` to `logistics` (fixes M5).
- The database refuses a contact linked to an event from another season.
- Points are calculated per season from activities, counting each contact once at its current method and owner. Current 2026 scores are saved first, because some may have been edited by hand.
- Add `copied_from_id` on contacts. A copy is a new row, so editing it never touches 2026, and copying gives no points.

### Rules enforced by the database

1. No access when signed out, including through views.
2. A user reads only seasons granted to them, and only while not disabled.
3. A user writes only in a granted season that is not read-only, on records they own. Admins can write on all records in active seasons.
4. Only admins change members, seasons and grants.
5. The last active admin cannot be removed, demoted or disabled.
6. Permissions are looked up on every request, so removing access affects open sessions on their next request. The app also signs the user out.
7. Unlisted emails are refused at account creation, and email/password sign-up is turned off.

**Prototype result (temporary local Postgres, 2026 read-only, 2027 active):**

| User | Reads | Adds to 2026 | Adds to 2027 | Adds members |
|---|---|---|---|---|
| Admin | 2026, 2027 | No | Yes | Yes |
| 2026 only | 2026 | No | No | No |
| 2027 only | 2027 | No | Yes | No |
| Both | 2026, 2027 | No | Yes | No |
| Disabled | Nothing | No | No | No |
| Unknown | Nothing | No | No | No |

Moving a row between seasons was refused in every case, and disabling the only admin was refused. This proves the rules, not the final migration.

### Order of work

1. Full backup, restored into a test project to prove it works.
2. Add new tables and columns. Fill 2026. Import the 102 emails with their current role and 2026 access.
3. Compare row counts and totals before and after.
4. Deploy the new app, then switch on the new rules and remove the old ones.
5. Create 2027, empty.

**Undo:** existing columns and rows are never deleted. Rollback restores the previous policies and app version, and leaves the new columns unused. The C1 leak stays closed after a rollback.

## 5. Still unknown

- Live policies, triggers, storage and foreign keys. Run `audit/inventory.sql` (read-only) to answer this.
- Whether live matches the migrations in the repo.
- Whether the GitHub repository is public, and whether old commits contain secret keys.
- Real Google sign-in, real phones and Safari.
