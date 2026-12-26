# 2. Server, database and security

SBM has a small server of its own, `server/`. On Vercel it runs as one function, `api/index.ts`, with a
Postgres database next to it. It knows five things:

| Request | What it does |
|---|---|
| `POST /api/join` | Makes an account, a profile and the standard goals, all at once or not at all, and signs in |
| `POST /api/sign-in` | Checks email and password, and gives this phone a key |
| `POST /api/sign-out` | Forgets the key of this phone |
| `GET /api/me` | Everything about the person whose key it is |
| `POST /api/save` | Writes that person's own rows in one table |

| File | Holds |
|---|---|
| `server/app.ts` | Which request goes where, and what is answered |
| `server/accounts.ts` | Passwords, keys, and the limit on tries |
| `server/days.ts` | Loading and saving. Lists every column that a person may write |
| `server/database.ts` | Transactions, and running as a person |
| `server/migrations/` | The tables. `scripts/migrate.mjs` brings a database up to date before each build on Vercel |

## Two locks

1. The server takes the person from the key, never from what was sent. It writes only tables and columns
   that it lists itself.
2. The database checks again. Each request runs as the role `person`, and row security shows that role
   only the rows of the one person the request is for. A mistake in the server cannot open someone
   else's days.

| Table | Own row | Someone else's | Signed out |
|---|---|---|---|
| `profiles` | read, change (not the joining day) | nothing | nothing |
| `targets` | read, change | nothing | nothing |
| `checkins`, `health_days`, `weights` | read, add, change | nothing | nothing |
| everything in `private` | nothing | nothing | nothing |

Nobody can delete rows from the app. A row can be dated tomorrow in UTC at the latest, which is the
furthest ahead a phone can be, and 2020 at the earliest.

## Accounts

- A password is kept only as scrypt with a salt of its own. A key is kept only as a fingerprint. Neither
  can be turned back.
- A phone stays signed in. A key that was not used for half a year stops working.
- After ten tries in a quarter of an hour, for one email or from one address, there is a pause.
- There is room for 6 accounts. SBM is for two people, and its address is public, so this keeps strangers
  from filling the database. With as many places as there are accounts, nobody else can join. The owner
  changes it in the database's SQL editor:

```sql
update private.settings set places = 2;
```

There is no "forgot password" in version 1, because SBM sends no emails. The owner can help with
[the setup guide](../setup.md).

## Tests

`npm run test:db`, 57 tests. They ask the running server over the network, as two people and as a
stranger, and then ask the database directly as the wrong person.

On this computer `scripts/database.mjs` runs that same server with a real Postgres inside Node
(PGlite). Nothing needs Docker. GitHub runs the same tests against a Postgres 18 on the network, through
the same driver as the live app, and that run is the one that counts. In both, the owner is no superuser.

21 protections were taken out one at a time in a copy: running as a person, row security on each of the
five tables, the lists of tables and columns, the password check, the fingerprint, the half year, the
limits, and so on. The tests failed for 20 of them. The other is a lock that makes tries wait for each
other when they arrive at the same moment. The database used here has a single connection, so without the
lock nothing changes.
