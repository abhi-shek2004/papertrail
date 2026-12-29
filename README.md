# PaperTrail order tracker

A small app for an operations team to track document orders, and for customers to check on theirs.

## Run it

You need Node.js 22 or newer.

```sh
npm install
npm test
npm run dev
```

Open http://localhost:3000. The first run creates a SQLite database and loads the sample orders. Your changes survive a restart. `npm run db:reset` goes back to the sample data.

| Page | What it is for |
| --- | --- |
| `/` | The public front page. It tells the story of an order, then lets customers track theirs |
| `/track` | The customer's lookup on its own. Try `PT-1003` with `mei.tanaka@example.com` |
| `/dashboard` | The team's overview: counts, when orders are due, and the latest changes |
| `/orders` | All orders, with search and filters for stage, late and at risk |
| `/orders/PT-1007` | One order: move it, hold it, log a chase, see its history |
| `/today` | Part 2: which orders to work on today |

**To change "today"**, edit `TODAY` in `src/config.ts`. Set it to `null` to use the real date.

## Where things are

- `src/domain`: the rules, as plain functions with no database or web code. Start with `transitions.ts`.
- `src/server`: the database, the clock and the import.
- `src/app`: the pages and two API routes.
- `src/components/trail`: the gold threads on the front page. Only decoration.

Every move goes through `applyAction` in `transitions.ts`, on the server. The buttons call the same API anyone else could call.

## Beyond the brief

- **Overview** with a chart of when open orders are due, so a busy day is visible before it arrives.
- **Log a chase.** Many orders are stuck with someone else. A chase goes in the history with a note, and the order leaves today's picks until tomorrow.
- **Search** by reference, name or email, for when a customer calls.
- **The front page.** Its threads gather into one trail, pass through the five real stages, loop back for a hold, and weave a guilloché, the engraved pattern on official certificates. The colours and mood come from a reference page I liked. The animation code was written for this project. It respects "reduce motion", and the page works without it.

## Choices I made where things were unclear

**Dates**
- An order received on a weekend starts counting on Monday, like one received on Friday.
- An order due today is at risk, not late. It becomes late tomorrow.
- **A hold does not stop the clock.** The brief defines late by the due date and gives no exception. Pausing the clock would also hide orders that are stuck.
- `neededBy` does not change late or at risk, which measure our own target. The list points out when a customer needs an order before our due date, and Part 2 uses it.
- After a hold, `stageSince` is the day the order came back, because that is when it re-entered the stage.
- A delivered order shows as done, even if it was delivered late (PT-1005 was).

**Untidy data**
- PT-1003's email has capitals and a trailing space. Emails are trimmed and lower-cased on import and on lookup.
- PT-1007 and PT-1008 look like the same order entered twice. I flag them but don't merge them, because two family members could share an email.
- PT-1009 is on hold with no reason. It is imported and flagged. New holds must have a reason.
- Anything worse, such as an impossible date or unknown stage, stops the import with an error.

**Moving orders**
- Each request says which stage the person was looking at. If the order has moved since, the server refuses. Otherwise a double click would move an order two stages.
- There is no undo, because the brief only allows moves forward. A wrong click needs a developer for now.
- History starts with an entry for the import, so the starting stage is never lost.

**What customers don't see**
- Staff names, late and at-risk labels, the history, and their own name and email repeated back.
- The hold reason. It is a free-text staff note, so it could say anything. They see that the order is paused.
- A due date that has passed. They see that it is taking longer than planned.
- Whether a reference exists. A wrong email and a wrong reference get the same answer.

**Database setup**
- `scripts/setup.ts` runs the SQL in `prisma/migrations` instead of `prisma migrate`. It only handles a new database, so a second migration would be the time to switch to `prisma migrate deploy`.

## Part 2: which 10 orders?

**How it picks.** Each order's deadline is our due date or the customer's own date, whichever is sooner. A deadline is pressing if it has passed or is within 2 working days. The page lists:

1. pressing orders the team can move now
2. pressing orders stuck with someone else, to chase
3. other orders the team can move now

The earliest deadline comes first in each group. Work that moves an order today beats a chase that might not. Possible duplicates share one place. Orders waiting on someone else with time to spare are left out, even if that means fewer than 10. Each pick says what to do and why.

**Where it picks badly.** If 12 orders she can move are already late, they fill all 10 places. An order due today, which she could still save, gets missed.

**What I'd ask her first.**
- Is it worse to leave a late order another day, or to let a new one become late?
- How long does each step take? Ten submissions may not equal ten quick checks.
- Does chasing an issuing office work?

## The tool that was new to me

> TODO (write this yourself): which tool, how you learned it, and one thing that confused you.

## How I used AI

> TODO (check this and make it yours): Claude wrote the first version of the code, the tests and this README from the brief. Say what you read, checked, changed or rewrote, and one thing it got wrong or you changed.

## Unfinished, and what I'd do next

- **No login.** Anyone who can open the app can see and change every order. This must be fixed before real use, and the front page shouldn't link to the dashboard. The link is there so you can find both.
- **No limit on lookups.** Someone could keep guessing references for a known email on the customer page.
- **No way to add a missing hold reason** without taking the order off hold first.
- There are no browser tests. The tests cover the rules, the API and the database.

> TODO: roughly how long you spent.
