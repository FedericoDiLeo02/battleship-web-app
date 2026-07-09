
// Data Access Object (DAO) for managing users, stats, matches, tournaments, ships, shots
import sqlite3 from 'sqlite3';
import crypto from 'crypto';
import { User, Match, Ship, Tournament } from './BSModels.js';

// open the database
const db = new sqlite3.Database('battleship.sqlite', (err) => {
  if (err) throw err;
});

const rowToMatch = (row) => new Match(
  row.id, row.userId, row.tournamentId, row.difficulty, row.gridSize,
  row.torpedoes, row.torpedoesLeft, row.status, row.startedAt, row.endedAt
);

const rowToShip = (row) => new Ship(
  row.id, row.matchId, row.size, row.orientation, row.startRow, row.startCol,
  row.hitCount, row.sunk
);

/** USERS **/

// verify username/password
export const getUser = (username, password) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM users WHERE username = ?';
    db.get(sql, [username], (err, row) => {
      if (err) return reject(err);
      if (row === undefined) return resolve(false);

      crypto.scrypt(password, row.salt, 64, (err, hashedPassword) => {
        if (err) return reject(err);

        const storedHash = Buffer.from(row.hash, 'hex');

        const match = storedHash.length === hashedPassword.length &&
          crypto.timingSafeEqual(storedHash, hashedPassword);

        if (!match) resolve(false);
        else resolve(new User(row.id, row.username, row.name));
      });
    });
  });
};

// all registered users (used by the stats page)
export const getAllUsers = () => {
  return new Promise((resolve, reject) => {
    db.all('SELECT id, username, name FROM users', [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows.map(r => new User(r.id, r.username, r.name)));
    });
  });
};

/** STATS **/

// aggregated rows: for each user and difficulty, how many matches played/won/lost
export const getStatsRows = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT u.id, u.username, u.name, m.difficulty,
        COUNT(*) as played,
        SUM(CASE WHEN m.status = 'won' THEN 1 ELSE 0 END) as won,
        SUM(CASE WHEN m.status = 'lost' THEN 1 ELSE 0 END) as lost
      FROM users u
      INNER JOIN matches m ON u.id = m.userId
      WHERE m.status <> 'ongoing'
      GROUP BY u.id, m.difficulty
      ORDER BY u.username, m.difficulty
    `;
    db.all(sql, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

/** MATCHES **/

// match history of a given user, each row carrying its tournament code
export const getUserMatches = (userId) => {
  return new Promise((resolve, reject) => {
    const sql = `SELECT m.*, t.code AS tournamentCode
                 FROM matches m LEFT JOIN tournaments t ON m.tournamentId = t.id
                 WHERE m.userId = ? ORDER BY m.startedAt DESC`;
    db.all(sql, [userId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows.map(row => {
        const match = rowToMatch(row);
        match.tournamentCode = row.tournamentCode;
        return match;
      }));
    });
  });
};

// single match by id (used to verify existence/ownership before any gameplay action)
export const getMatchById = (id) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM matches WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row ? rowToMatch(row) : false); //404
    });
  });
};

// create a new match (casual or tournament) with status 'ongoing'
export const createMatch = (userId, tournamentId, difficulty, gridSize, torpedoes, startedAt) => {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO matches (userId, tournamentId, difficulty, gridSize, torpedoes, torpedoesLeft, status, startedAt)
                 VALUES (?, ?, ?, ?, ?, ?, 'ongoing', ?)`;
    db.run(sql, [userId, tournamentId, difficulty, gridSize, torpedoes, torpedoes, startedAt], function (err) {
      if (err) reject(err);
      else resolve(this.lastID);
    });
  });
};

// update torpedoes left, status and end time after a shot
export const updateMatchAfterShot = (matchId, torpedoesLeft, status, endedAt) => {
  return new Promise((resolve, reject) => {
    const sql = 'UPDATE matches SET torpedoesLeft = ?, status = ?, endedAt = ? WHERE id = ?';
    db.run(sql, [torpedoesLeft, status, endedAt, matchId], function (err) {
      if (err) reject(err);
      else resolve(this.changes);
    });
  });
};

// delete a match, its ships and its shots.
export const deleteMatch = (matchId) => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('DELETE FROM shots WHERE matchId = ?', [matchId]);
      db.run('DELETE FROM ships WHERE matchId = ?', [matchId]);
      db.run('DELETE FROM matches WHERE id = ?', [matchId], function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  });
};

// delete every casual match abandoned by closing the browser.
export const deleteAnonymousMatches = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('DELETE FROM shots WHERE matchId IN (SELECT id FROM matches WHERE userId IS NULL)');
      db.run('DELETE FROM ships WHERE matchId IN (SELECT id FROM matches WHERE userId IS NULL)');
      db.run('DELETE FROM matches WHERE userId IS NULL', function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  });
};

// the match id a user already has in a tournament, if any
export const getUserMatchInTournament = (tournamentId, userId) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT id FROM matches WHERE tournamentId = ? AND userId = ?';
    db.get(sql, [tournamentId, userId], (err, row) => {
      if (err) reject(err);
      else resolve(row ? row.id : false);
    });
  });
};

// the first match created in a tournament (its ships are reused for every joiner)
export const getFirstMatchIdOfTournament = (tournamentId) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT id FROM matches WHERE tournamentId = ? ORDER BY id ASC LIMIT 1';
    db.get(sql, [tournamentId], (err, row) => {
      if (err) reject(err);
      else resolve(row ? row.id : false);
    });
  });
};

/** TOURNAMENTS **/

// tournament by its join code
export const getTournamentByCode = (code) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM tournaments WHERE code = ?', [code], (err, row) => {
      if (err) reject(err);
      else resolve(row ? new Tournament(row.id, row.code, row.difficulty, row.gridSize, row.creatorId, row.createdAt) : false);
    });
  });
};

// tournament by its id (used to expose the join code on a tournament match)
export const getTournamentById = (id) => {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM tournaments WHERE id = ?', [id], (err, row) => {
      if (err) reject(err);
      else resolve(row ? new Tournament(row.id, row.code, row.difficulty, row.gridSize, row.creatorId, row.createdAt) : false);
    });
  });
};

// create a new tournament
export const createTournament = (code, difficulty, gridSize, creatorId, createdAt) => {
  return new Promise((resolve, reject) => {
    const sql = 'INSERT INTO tournaments (code, difficulty, gridSize, creatorId, createdAt) VALUES (?, ?, ?, ?, ?)';
    db.run(sql, [code, difficulty, gridSize, creatorId, createdAt], function (err) {
      if (err) reject(err);
      else resolve(this.lastID);
    });
  });
};

/** SHIPS **/

// create a ship for a match
export const createShip = (matchId, size, orientation, startRow, startCol) => {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO ships (matchId, size, orientation, startRow, startCol, hitCount, sunk)
                 VALUES (?, ?, ?, ?, ?, 0, 0)`;
    db.run(sql, [matchId, size, orientation, startRow, startCol], function (err) {
      if (err) reject(err);
      else resolve(this.lastID);
    });
  });
};

// all ships of a match
export const getShipsByMatch = (matchId) => {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM ships WHERE matchId = ?', [matchId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows.map(rowToShip));
    });
  });
};

// update a ship's hit count and sunk status
export const updateShipHit = (shipId, hitCount, sunk) => {
  return new Promise((resolve, reject) => {
    db.run('UPDATE ships SET hitCount = ?, sunk = ? WHERE id = ?', [hitCount, sunk, shipId], function (err) {
      if (err) reject(err);
      else resolve(this.changes);
    });
  });
};

/** SHOTS **/

// all shots fired in a match, in chronological order
export const getShotsByMatch = (matchId) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT row, col, result, shotAt FROM shots WHERE matchId = ? ORDER BY shotAt ASC';
    db.all(sql, [matchId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// record a new shot, or return false if the cell was already shot
export const createShot = (matchId, row, col, result, shotAt) => {
  return new Promise((resolve, reject) => {
    const checkSql = 'SELECT id FROM shots WHERE matchId = ? AND row = ? AND col = ?';
    db.get(checkSql, [matchId, row, col], (err, existing) => {
      if (err) return reject(err);
      if (existing) return resolve(false);

      const insertSql = 'INSERT INTO shots (matchId, row, col, result, shotAt) VALUES (?, ?, ?, ?, ?)';
      db.run(insertSql, [matchId, row, col, result, shotAt], function (err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });
  });
};

// how many ships of a match are still not sunk (0 = match won)
export const countUnsunkShips = (matchId) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT COUNT(*) as cnt FROM ships WHERE matchId = ? AND sunk = 0';
    db.get(sql, [matchId], (err, row) => {
      if (err) reject(err);
      else resolve(row.cnt);
    });
  });
};
