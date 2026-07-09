# Exam #2: "Battleship"
## Student: s360592 Federico Di Leo

## React Client Application Routes

- Route `/`: Home page. For anonymous users it shows buttons to start a casual match (easy/intermediate/hard). For authenticated users it shows, instead, the tournament panel (create a tournament with the difficulty buttons easy/intermediate/hard, or join an existing one by entering its code) and their own match history. Both cases show a link to the global statistics.

- Route `/login`: Login page. Contains the form to enter username and password.

- Route `/match/:matchId`: Ongoing match page. Shows the interactive NxN grid to fire shots at, the number of remaining torpedoes, and (if the match is part of a tournament) its code. When the match ends, it automatically redirects to the result page.

- Route `/match/:matchId/result`: End-of-match page. Shows the outcome (win/loss) and the grid with the revealed ship placement (shown as soon as the match is over, for both casual and tournament matches).

- Route `/stats`: Statistics page. Shows, for each registered user, the number of matches played/won/lost and the win percentage for each difficulty.

- Route `*`: Page for invalid routes (Not Found).

## API Server

- POST `/api/sessions`
  - description: logs a user in.
  - body request: `{ "username": "MagnusCarlsen", "password": "..." }`
  - body response: `{ "id": 1, "username": "MagnusCarlsen", "name": "Magnus Carlsen" }`
  - **Success**: `201 Created` – returns the user's information
  - **Error**: `401 Unauthorized` – invalid credentials (no body with details)

- DELETE `/api/sessions/current`
  - description: logs the current user out, ending the session (if any).
  - **Success**: `200 OK`

- GET `/api/sessions/current`
  - description: checks whether a user is currently authenticated and returns their data.
  - body response: `{ "id": 1, "username": "MagnusCarlsen", "name": "Magnus Carlsen" }`
  - **Success**: `200 OK` – returns the user's information
  - **Error**: `401 Unauthorized` – user not authenticated

- GET `/api/stats`
  - description: returns, for each registered user, the played/won/lost match statistics broken down by difficulty.
  - body response:
```json
[
  {
    "id": 1,
    "username": "MagnusCarlsen",
    "name": "Magnus Carlsen",
    "stats": {
      "easy": { "played": 1, "won": 1, "lost": 0, "winPercentage": 100 }
    }
  }
]
```
  - **Success**: `200 OK` – returns the statistics for all users
  - **Error**: `500 Internal Server Error`

- GET `/api/matches`
  - description: returns the match history of the authenticated user.
  - authentication: required
  - body response: array of `{ id, tournamentCode, difficulty, gridSize, torpedoes, torpedoesLeft, status, startedAt, endedAt }`
  - **Success**: `200 OK` – returns the list of matches
  - **Error**:
    - `401 Unauthorized` – user not authenticated
    - `500 Internal Server Error`

- POST `/api/matches/casual`
  - description: creates a new casual match, placing the ships randomly according to the chosen difficulty. Casual matches are reserved for anonymous (non-logged-in) users and are never saved: a registered user plays tournaments instead.
  - body request: `{ "difficulty": "easy" }`
  - body response: `{ "matchId": 1, "gridSize": 8, "shipSizes": [2,3,3,4,5], "torpedoes": 40 }`
  - **Success**: `201 Created`
  - **Error**:
    - `400 Bad Request` – invalid difficulty
    - `500 Internal Server Error`

- POST `/api/tournaments`
  - description: creates a new tournament with a unique code, places the ships, and creates the first match (the creator's).
  - authentication: required
  - body request: `{ "difficulty": "hard" }`
  - body response: `{ "tournamentId": 1, "code": "ZHYKLE", "matchId": 3 }`
  - **Success**: `201 Created`
  - **Error**:
    - `400 Bad Request` – invalid difficulty
    - `401 Unauthorized` – user not authenticated
    - `500 Internal Server Error`

- POST `/api/tournaments/:code/join`
  - description: enrolls the authenticated user in an existing tournament, reusing the same ship placement as the tournament's other matches.
  - authentication: required
  - request parameters: `:code` (tournament code)
  - body response: `{ "matchId": 4, "code": "ZHYKLE" }`
  - **Success**: `201 Created`
  - **Error**:
    - `401 Unauthorized` – user not authenticated
    - `404 Not Found` – tournament not found
    - `409 Conflict` – the user already has a match in this tournament
    - `500 Internal Server Error`

- GET `/api/matches/:matchId`
  - description: returns the state of a match (shots fired, torpedoes left, outcome). The ship placement is included only once the match is over (won/lost), for both casual and tournament matches, and is never sent while the match is ongoing.
  - authentication: required only if the match belongs to a registered user
  - request parameters: `:matchId`
  - body response: `{ "matchId", "difficulty", "gridSize", "torpedoes", "torpedoesLeft", "status", "shipSizes", "shots": [...], "tournamentCode", "ships": [...] }` (`tournamentCode` is `null` for non-tournament matches; `ships` is present only when the match is over)
  - **Success**: `200 OK`
  - **Error**:
    - `403 Forbidden` – the match belongs to another user
    - `404 Not Found` – match not found
    - `500 Internal Server Error`

- POST `/api/matches/:matchId/shots`
  - description: registers a shot on the grid, updates the state of the hit ship (if any), and determines whether the match is over.
  - authentication: required only if the match belongs to a registered user
  - request parameters: `:matchId`
  - body request: `{ "row": 2, "col": 5 }`
  - body response: `{ "result": "hit_and_sunk", "torpedoesLeft": 39, "matchStatus": "ongoing", "sunkShipSize": 3 }`
  - **Success**: `200 OK`
  - **Error**:
    - `400 Bad Request` – match already finished, invalid coordinates, or cell already shot
    - `403 Forbidden` – the match belongs to another user
    - `404 Not Found` – match not found
    - `500 Internal Server Error`

## Database Tables

- Table `users` - Registered users. Contains `id`, `username`, `name`, `hash` and `salt` (hashed and salted password).
- Table `matches` - Every match played, casual or tournament. Contains `id`, `userId` (NULL for anonymous casual matches), `tournamentId` (NULL if not a tournament match), `difficulty`, `gridSize`, `torpedoes`, `torpedoesLeft`, `status` (`ongoing`/`won`/`lost`), `startedAt`, `endedAt`.
- Table `ships` - Ship positions for each match. Contains `id`, `matchId`, `size`, `orientation` (`H`/`V`), `startRow`, `startCol`, `hitCount`, `sunk`. Never sent to the client while the match is ongoing.
- Table `shots` - Every shot fired in each match. Contains `id`, `matchId`, `row`, `col`, `result` (`water`/`hit`/`hit_and_sunk`), `shotAt`.
- Table `tournaments` - Tournaments created by users. Contains `id`, `code` (unique code to join), `difficulty`, `gridSize`, `creatorId`, `createdAt`.

## Main React Components

- `App.jsx`: root component. Manages the authenticated user's state, session restoration on startup, login/logout handlers, and the application's routes, passing `user`/`onLogin`/`onLogout` as props to child components.
- `NavBar.jsx`: navigation bar. Shows links to Home/Statistics, a "How to Play" popover with the game rules, and the login/logout button depending on the user's state.
- `HomePage.jsx`: for anonymous users, buttons to start a casual match; for authenticated users, the tournament panel (create by difficulty / join by code) and the history of the user's own matches.
- `LoginPage.jsx`: login form with error handling.
- `MatchPage.jsx`: interactive NxN grid to fire shots at, real-time state updates, and automatic redirect to the result page at the end of the match.
- `ResultPage.jsx`: grid with the revealed ships and the match outcome.
- `StatsPage.jsx`: table of global statistics for all users.
- `NotFoundPage.jsx`: page shown for invalid routes (404).
- `ErrorAlert.jsx`, `LoadingSpinner.jsx`: reusable components for errors and loading states.
- `API.mjs`: module that centralizes all `fetch` calls to the server (authentication, matches, tournaments, statistics).

## Screenshot

![Home page](./screen/screenHomePageAnonymous.png)
![Login page](./screen/screenLoginPage.png)
![Home page](./screen/screenHomePageLoggedIn.png)
![Match page](./screen/screenMatchPage.png)
![Result page](./screen/screenResultPage.png)
![Stats page](./screen/screenStatsPage.png)

## Users Credentials

| Username | Password | Notes |
|----------|----------|-------|
| MagnusCarlsen | ChessGoat | 2 wins (easy, hard), 1 loss (intermediate) |
| LeoMessi | FootballGoat | 1 win (intermediate), 1 loss (hard) |
| MichaelJordan | BasketGoat | No matches played |

## AI Usage

During the development of this project, I used Claude Code to help write and debug the code, fix errors and inconsistencies, and assist in writing this README. I reviewed and verified all AI-generated suggestions, adapting them when necessary, and made sure I understood every change.
