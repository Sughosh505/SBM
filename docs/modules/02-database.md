# 2. Database and security

`supabase/migrations/` holds the tables, the rules about who may touch them, and how many accounts there
is room for.
`supabase/functions/join` is the only way to get an account.

## Who can do what

| Table | Own row | Someone else's | Signed out |
|---|---|---|---|
| `profiles` | read, change (not the joining day) | nothing | nothing |
| `targets` | read, change | nothing | nothing |
| `checkins`, `health_days`, `weights` | read, add, change | nothing | nothing |

- Nobody can delete rows from the app.
- `profiles` can only be created by the join function, and every other table depends on it. An
  account made any other way can sign in and store nothing.
- A row can be dated tomorrow in UTC at the latest, which is the furthest ahead a phone can be.

## Joining

1. The app sends the name, email, password and the phone's date to `join`.
2. The function makes the account, the profile and the standard goals. If any part fails, the account
   is removed again.
3. The database refuses a new profile when every place is taken. There are 6 places. SBM is for two
   people, and its address is public, so this keeps strangers from filling the database.

To change the number of places, the owner runs this in the Supabase SQL editor. With as many places
as there are accounts, joining is closed:

```sql
update private.room set places = 2;
```

There is no "forgot password" in version 1, because the free plan cannot send emails to them. The
owner can set a new password from [the setup guide](../setup.md).

## Tests

`npm run test:db`. The tests go through the API with two people, an account that never joined, and a
signed-out visitor.

On a computer without Docker they use a stand-in, `scripts/database.mjs`: a real Postgres inside Node
(PGlite) with the same migrations, the same `join` function, and only the parts of Supabase's API that the
app uses. So row security is tested for real, while sign-in is imitated. GitHub runs the same tests
against the real Supabase, and that run is the one that counts.

Protections were also switched off on purpose: row security on all five tables, reading while signed
out, adding profiles, and the limit on accounts. The tests failed for every one of them.
