-- USERS
CREATE TABLE IF NOT EXISTS users (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  name    TEXT NOT NULL,
  hash    TEXT NOT NULL,
  salt    TEXT NOT NULL
);

-- TOURNAMENTS
CREATE TABLE IF NOT EXISTS tournaments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  code       TEXT UNIQUE NOT NULL,
  difficulty TEXT NOT NULL CHECK(difficulty IN ('easy','intermediate','hard')),
  gridSize   INTEGER NOT NULL CHECK(gridSize BETWEEN 5 AND 15),
  creatorId  INTEGER NOT NULL REFERENCES users(id),
  createdAt  TEXT NOT NULL
);

-- MATCHES
CREATE TABLE IF NOT EXISTS matches (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  userId       INTEGER REFERENCES users(id),
  tournamentId INTEGER REFERENCES tournaments(id),
  difficulty   TEXT NOT NULL CHECK(difficulty IN ('easy','intermediate','hard')),
  gridSize     INTEGER NOT NULL CHECK(gridSize BETWEEN 5 AND 15),
  torpedoes    INTEGER NOT NULL,
  torpedoesLeft INTEGER NOT NULL,
  status       TEXT NOT NULL CHECK(status IN ('ongoing','won','lost')),
  startedAt    TEXT NOT NULL,
  endedAt      TEXT   -- may be NULL if a match is ongoing
);

-- SHIPS
CREATE TABLE IF NOT EXISTS ships (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  matchId     INTEGER NOT NULL REFERENCES matches(id),
  size        INTEGER NOT NULL CHECK(size BETWEEN 2 AND 5),
  orientation TEXT NOT NULL CHECK(orientation IN ('H','V')),
  startRow    INTEGER NOT NULL CHECK(startRow >= 0),
  startCol    INTEGER NOT NULL CHECK(startCol >= 0),
  hitCount    INTEGER NOT NULL DEFAULT 0,
  sunk        INTEGER NOT NULL DEFAULT 0 CHECK(sunk IN (0,1))
);

-- SHOTS
CREATE TABLE IF NOT EXISTS shots (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  matchId INTEGER NOT NULL REFERENCES matches(id),
  row     INTEGER NOT NULL CHECK(row >= 0),
  col     INTEGER NOT NULL CHECK(col >= 0),
  result  TEXT NOT NULL CHECK(result IN ('water','hit','hit_and_sunk')),
  shotAt  TEXT NOT NULL
);
