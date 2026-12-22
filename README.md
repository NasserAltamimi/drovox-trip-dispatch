# Trip Dispatch

An API and a simple page for a transport company in Riyadh. The dispatcher sees today's trips,
assigns drivers and tracks each trip's status.

Built with Node.js, Express, MongoDB (Mongoose) and React (Vite).

## How to run it

You need Node.js 22 or newer. You do **not** need to install MongoDB: `npm run db` runs a local one
(the first run downloads it, so it takes longer).

**1. Backend setup**

```
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`. The default values work as they are.

**2. Database** (keep this terminal open)

```
cd backend
npm run db
```

**3. Import the data, then start the API** (second terminal)

```
cd backend
npm run import
npm start
```

The import prints every data problem it found. Running it again resets the database to the files.

**4. Page** (third terminal)

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

**Tests** (they use their own temporary database)

```
cd backend
npm test
```

## Project structure

```
data/                 the two JSON files
backend/
  index.js            connects to the database and starts the server
  scripts/            local database and import
  src/
    config/           database connection, and the fixed "now" (clock.js)
    models/           Driver, Trip, ImportIssue
    routes/           URLs
    controllers/      tripCtrl.js reads, actionCtrl.js changes trips
    utils/            the business rules: price, eligibility, status, data cleaning
    middleware/       error handler
  tests/              rules, import and API tests
frontend/src/         the React page
```

## API

| Method | Endpoint | Notes |
|---|---|---|
| GET | `/trips?status=&search=` | Today's trips by start time, each with its price and driver |
| GET | `/trips/:id/drivers` | Every driver with `eligible` and `reason` |
| POST | `/trips/:id/assign` | Body: `{ "driver_id": "D1" }` |
| POST | `/trips/:id/unassign` | |
| POST | `/trips/:id/start` | |
| POST | `/trips/:id/complete` | |
| POST | `/trips/:id/cancel` | |
| GET | `/summary` | Count per status, and upcoming trips without a driver |

Every error has the same shape: `{ "error": "message" }`

| Code | When |
|---|---|
| 400 | The request is wrong, for example `driver_id` is missing |
| 404 | The trip or the driver does not exist |
| 409 | A business rule does not allow it (status, conflict, seats, inactive driver) |
| 500 | A bug on the server. The details are logged, not returned |

## 3 decisions

**1. MongoDB instead of SQLite.** SQLite is simpler to set up and has strong transactions. I chose
MongoDB with Mongoose because it is what I studied with Express and React in my web course. The cost is
that MongoDB needs an extra setup step for transactions, and `npm run db` does it.

**2. One file for the eligibility rules.** `eligibility.js` is used by the assign endpoint, by the drivers
list and by the import. The alternative was to write the checks in each place, but then they could
become different from each other.

**3. Keep the first copy of the duplicated trip.** T-1006 appears twice with different times. The
alternatives were to use the last copy, to reject both, or to give one a new id. Nothing in the file says which
time is right, so I keep one trip, record the other, and show a warning so the dispatcher confirms the time.

## Data problems

Every problem is printed by the import and saved in the `importissues` collection with the original record.

| Trip | Problem | What I do |
|---|---|---|
| T-1006 | Appears twice, at 11:30 and at 12:30 | Keep the first, reject the second, warn the dispatcher |
| T-1012 | Assigned to D4, who is not active | Remove the driver, set it back to `scheduled`, warn |
| T-1008 | No dropoff and no distance | Import it with no price, warn |
| T-1013 | Passengers is the text `"3"` | Convert it to a number |
| T-1009 | Time is in `+03:00`, the others are in UTC | Convert it. All times are stored in UTC |
| T-1007 | 15 passengers, the biggest vehicle has 12 seats | Import it, warn. No driver is eligible |
| T-1010 | Still `scheduled`, but its time (07:00) has passed | Import it, warn. It is not counted as upcoming |

T-1011 is not a problem, but it ends after midnight (23:30 to 00:30). It counts as today because it starts today.

I assume `passenger_name` is the person who booked, so one name with 2 passengers (T-1004, for example) is not
a problem.

Problems that are not in these files but would be handled the same way:

- A record that cannot be read (empty, no id, no start time), or with an invalid date, duration, passengers
  or status, is rejected and recorded. The import continues.
- A distance that is missing, negative or not a number is treated as unknown: the trip is imported with no price.

## Preventing double assignment

Checking for a conflict and then saving is not enough: two requests can both check before either one saves.

1. Each assignment runs in one MongoDB **transaction**.
2. Before checking for conflicts, it **writes to the driver's document** (it adds 1 to `assign_count`).
3. Two requests for the same driver now write to the same document. MongoDB does not allow that in two
   transactions at once, so one of them fails and is run again automatically.
4. When it runs again it sees the trip that was just assigned, finds the conflict, and returns 409.

In a SQL database I would lock the driver's row with `SELECT ... FOR UPDATE` (`lockForUpdate()` in Laravel).
MongoDB has no such lock, so writing to the driver's document inside the transaction does the same job.

The transaction alone is not enough, because the two requests change two different trips. The write to the driver
is what makes them collide. A test sends both requests at the same time, 20 times, and expects
exactly one to succeed each time. Without the write to the driver, that test fails.

## What I would improve, and what is missing

- There is no way to edit a trip, so the dispatcher cannot fix the time of T-1006 or add the distance of T-1008.
- The page does not refresh by itself when another dispatcher changes something. It reloads after every action.
- `GET /trips?status=xyz` with an unknown status returns an empty list. A 400 error would be clearer.
- The driver in the responses includes `assign_count`, which is only an internal lock.
- Errors have a message but no fixed code. A code such as `DRIVER_CONFLICT` next to the message would let the
  page react to the kind of error without reading the text.
- The search runs in the server's memory, which is fine for one day's trips. With many trips I would move it
  to a search engine such as Elasticsearch.
- The import problems are only visible in the terminal and in the database, not in the API.
- The import expects a correct `drivers.json`. If a driver is invalid, the whole import stops and the old data stays.

## Where I used AI

I used Claude (Claude Code) for the whole project: the code, the tests and the first draft of this README.

What I changed or asked it to change:

- It suggested Python with FastAPI and SQLite. I chose Node.js, Express, MongoDB and React instead,
  because I studied them.
- Its first version of `cleanData.js` was 145 lines and checked for problems that are not in the data files.
  I asked it to shorten it, and it became about half that size.
- I walked through `price.js`, `eligibility.js`, `status.js`, `errorHandler.js` and the trips list with it,
  one file at a time, asking about the lines I did not understand. The rest I am still studying.
- I asked it to give the fixed numbers names and explain them (such as `60 * 1000` in `eligibility.js`), and to
  add a comment on why only the duration is converted to milliseconds.

Then I asked a second model (Claude Fable) to review the project. It gave five notes, and I decided on each:

- **Applied:** the import crashed on a record it could not read. The task says the import must not crash.
- **Applied:** bad values passed without a warning (negative distance, 2.5 passengers, a trip with no id).
  This came from my request to shorten the file, so a few checks were added back.
- **My own solution:** it noted that the search calls the API on every letter, and suggested leaving it.
  I did not agree. Starting the search at 3 letters was my idea, to reduce the requests.
- **Not done:** the unknown status filter and the `assign_count` field. Both are listed above.

Apart from these, the code is the AI's output without changes from me.

## Time

About 3.5 hours.
