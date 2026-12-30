# Deploying access management and seasons

Do the steps in order. Do not skip step 2.

| Done on live | Date |
|---|---|
| `0_close_public_leak.sql`, checked: signed-out requests get 401 on all six tables | 2026-12-30 |
| `0b_close_role_hole.sql`, checked: accounts can no longer change their role, and no admin is unexpected | 2026-12-30 |
| `audit/inventory.sql`, scripts compared with the result and adjusted | 2026-12-30 |

## 1. Stop accounts from promoting themselves

1. Run `supabase/deploy/0b_close_role_hole.sql` in Supabase > SQL Editor. Until then, any signed-in account can make itself superadmin. The current app keeps working.
2. Run `audit/check_roles.sql` (it only reads, and returns counts). Check that you know every `admin` and `superadmin`.
3. Authentication > Sign In / Providers: turn off **Allow new users to sign up**. Until step 5, any new account can read all companies and member emails. Existing people can still sign in. Step 6 turns it back on.
4. 19 existing accounts are on no list, but can still read data through the API. Run `supabase/private/0c_pause_unlisted.sql` to block them. It deletes nothing. An open session can last up to about an hour more.

## 2. Back up, and prove the backup works

1. Back up the live database (Supabase > Database > Backups, or `supabase db dump`).
2. Restore it into a separate, empty test project.
3. Run steps 3 to 6 on the test project first and check the app against it.

## 3. Add seasons and members

1. Run `supabase/deploy/1_structure.sql`. It only adds tables and columns. All existing rows become 2026, and the current app keeps working.
2. Create the member list: `node supabase/deploy/make_member_import.mjs`. It writes `supabase/private/2_members.sql`, which contains real emails and is ignored by git. Run that file in the SQL Editor.
3. The live project also has an `allowed_access` list that this app never used. Compare it with the new list. This returns only a count:

```sql
select count(*) from allowed_access a where not a.revoked
  and not exists (select 1 from members m where m.email = lower(trim(a.email)) and not m.disabled);
```

If it is not 0, those people were never able to use the current app. Add the ones you want on the Access page.

## 4. Deploy the new app

Push to `main`, or deploy as usual. Sign in once as the admin and open **Access & Seasons**.

## 5. Switch on the new rules

Run `supabase/deploy/3_enforce.sql`. It stops without changing anything if no signed-in admin exists. Do this right after step 4: until then the old rules still apply.

## 6. Settings in the Supabase dashboard

- Authentication > Hooks > Before User Created: choose `hook_only_listed_emails`.
- Authentication > Sign In / Providers > Email: turn off.
- Run `supabase/deploy/6_unpause.sql`, so that a paused person can sign in if you add them later.
- Then turn **Allow new users to sign up** back on, or new members cannot sign in.

## 7. Create 2027

In the app: Access & Seasons > Seasons > Create. Then give it to people in the People tab, and copy contacts if you want.

## Undo

| After step | How to undo |
|---|---|
| 3 | Nothing needed. The old app ignores the new tables and columns |
| 4 | Redeploy the previous version (commit `e2ac031`) |
| 5 | Run `supabase/deploy/9_rollback.sql`, then redeploy the previous version |

The rollback keeps every row and keeps both emergency fixes. The old app has no seasons, so after an undo it shows 2027 records together with 2026.
