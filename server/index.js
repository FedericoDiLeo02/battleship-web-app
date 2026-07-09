import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import session from 'express-session';
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';

import {
  getUser, getAllUsers, getStatsRows,
  getUserMatches, getMatchById, createMatch, updateMatchAfterShot,
  deleteMatch, deleteAnonymousMatches,
  getUserMatchInTournament, getFirstMatchIdOfTournament,
  createShip, getShipsByMatch, updateShipHit,
  getShotsByMatch, createShot, countUnsunkShips,
  getTournamentByCode, getTournamentById, createTournament
} from './dao.js';

import { placeShips } from './shipPlacement.js';
import { generateTournamentCode } from './tournament.js';

// Initialization
const app = express();
const port = 3001;

// Middleware

app.use(express.json());
app.use(morgan('dev'));
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));


// Passport

passport.use(new LocalStrategy(async function verify(username, password, cb) {
  const user = await getUser(username, password);
  if (!user) 
    return cb(null, false, 'Incorrect username or password.');
  return cb(null, user);
}));

passport.serializeUser(function (user, cb) {
  cb(null, user);
});

passport.deserializeUser(function (user, cb) {
  return cb(null, user);
});


const isLoggedIn = (req, res, next) => {
  if(req.isAuthenticated()) {
    return next();
  }
  return res.status(401).json({error: "Not authorized"});
}

app.use(session({
  secret: "shhhhh... it's a secret!",
  resave: false,
  saveUninitialized: false,
}));
app.use(passport.authenticate('session'));

/* ROUTES */

// AUTH

// POST /api/sessions (login)
app.post('/api/sessions', passport.authenticate('local'), (req, res) => {
  return res.status(201).json(req.user);
});

// DELETE /api/sessions/current (logout)
app.delete('/api/sessions/current', (req, res) => {
  req.logout(() => {
    res.end();
  });
});

// GET /api/sessions/current (check current session)
app.get("/api/sessions/current", (req, res) => {
  if(req.isAuthenticated()) {
    res.json(req.user);}
  else
    res.status(401).json({error: "Not authenticated"});
});

// STATS

// GET /api/stats (all users' win/loss stats, divided by difficulty)
app.get('/api/stats', async (req, res) => {
  try {
    const rows = await getStatsRows();

    const statsMap = {};
    for (const row of rows) {
      if (!statsMap[row.id]) {
        statsMap[row.id] = { id: row.id, username: row.username, name: row.name, stats: {} };
      }
      statsMap[row.id].stats[row.difficulty] = {
        played: row.played, won: row.won, lost: row.lost,
        winPercentage: row.played > 0 ? Math.round((row.won / row.played) * 100) : 0
      };
    }

    const allUsers = await getAllUsers();
    for (const u of allUsers) {
      if (!statsMap[u.id])
        statsMap[u.id] = { id: u.id, username: u.username, name: u.name, stats: {} };
    }

    res.json(Object.values(statsMap));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// USER MATCHES

// GET /api/matches (logged-in user's match history)
app.get('/api/matches', isLoggedIn, async (req, res) => {
  try {
    const matches = await getUserMatches(req.user.id);

    res.json(matches.map(m => ({
      id: m.id, tournamentCode: m.tournamentCode, difficulty: m.difficulty, gridSize: m.gridSize,
      torpedoes: m.torpedoes, torpedoesLeft: m.torpedoesLeft,
      status: m.status, startedAt: m.startedAt, endedAt: m.endedAt
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CASUAL MATCH

const DIFFICULTY_CONFIG = {
  easy:         { gridSize: 8,  ships: [2,3,3,4,5],         torpedoes: 40 },
  intermediate: { gridSize: 12, ships: [2,2,3,3,4,4,5],     torpedoes: 70 },
  hard:         { gridSize: 15, ships: [2,2,2,3,3,3,4,4,4], torpedoes: 70 }
};

// POST /api/matches/casual (create a casual match with randomly placed ships)
app.post('/api/matches/casual', async (req, res) => {
  const { difficulty } = req.body;
  if (!DIFFICULTY_CONFIG[difficulty])
    return res.status(400).json({ error: 'Invalid difficulty' });

  try {
    const config = DIFFICULTY_CONFIG[difficulty];
    const ships = placeShips(config.gridSize, config.ships);
    const now = new Date().toISOString();
    const userId = null;    // Casual matches are reserved for anonymous users: a logged-in user plays tournaments, not casual matches.

    const matchId = await createMatch(userId, null, difficulty, config.gridSize, config.torpedoes, now);

    for (const ship of ships) {
      await createShip(matchId, ship.size, ship.orientation, ship.startRow, ship.startCol);
    }

    res.status(201).json({ matchId, gridSize: config.gridSize, shipSizes: config.ships, torpedoes: config.torpedoes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// TOURNAMENT

// POST /api/tournaments (create a tournament and its first match)
app.post('/api/tournaments', isLoggedIn, async (req, res) => {
  const { difficulty } = req.body;
  if (!DIFFICULTY_CONFIG[difficulty])
    return res.status(400).json({ error: 'Invalid difficulty' });

  try {
    const config = DIFFICULTY_CONFIG[difficulty];
    const ships = placeShips(config.gridSize, config.ships);
    const now = new Date().toISOString();

    let code;
    for (let i = 0; i < 10; i++) {
      code = generateTournamentCode();
      const existing = await getTournamentByCode(code);
      if (!existing) break;
    }

    const tournamentId = await createTournament(code, difficulty, config.gridSize, req.user.id, now);
    const matchId = await createMatch(req.user.id, tournamentId, difficulty, config.gridSize, config.torpedoes, now);

    for (const ship of ships) {
      await createShip(matchId, ship.size, ship.orientation, ship.startRow, ship.startCol);
    }

    res.status(201).json({ tournamentId, code, matchId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tournaments/:code/join (join an existing tournament, same ship layout)
app.post('/api/tournaments/:code/join', isLoggedIn, async (req, res) => {
  try {
    const tournament = await getTournamentByCode(req.params.code);
    if (!tournament) return res.status(404).json({ error: 'Tournament not found' });

    const existing = await getUserMatchInTournament(tournament.id, req.user.id);
    if (existing) return res.status(409).json({ error: 'Already joined this tournament' });

    const config = DIFFICULTY_CONFIG[tournament.difficulty];
    const firstMatchId = await getFirstMatchIdOfTournament(tournament.id);
    const tournamentShips = await getShipsByMatch(firstMatchId);

    const now = new Date().toISOString();
    const matchId = await createMatch(req.user.id, tournament.id, tournament.difficulty, tournament.gridSize, config.torpedoes, now);

    for (const ship of tournamentShips) {
      await createShip(matchId, ship.size, ship.orientation, ship.startRow, ship.startCol);
    }

    res.status(201).json({ matchId, code: tournament.code });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GAMEPLAY

const verifyMatch = async (req, res, next) => {
  try {
    const match = await getMatchById(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found' });
    if (match.userId !== null) {
      if (!req.isAuthenticated() || req.user.id !== match.userId)
        return res.status(403).json({ error: 'Forbidden' });
    }
    req.match = match;
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/matches/:matchId (match state; ships revealed only when it's safe)
app.get('/api/matches/:matchId', verifyMatch, async (req, res) => {
  try {
    const match = req.match;
    const shots = await getShotsByMatch(match.id);
    const ships = await getShipsByMatch(match.id);

    let tournamentCode = null;

    if (match.tournamentId) {
      const tournament = await getTournamentById(match.tournamentId);
      tournamentCode = tournament ? tournament.code : null;
    }

    const revealShips = match.status !== 'ongoing';   // Ships are revealed as soon as each player finish their own match.

    const response = {
      matchId: match.id, difficulty: match.difficulty, gridSize: match.gridSize,
      torpedoes: match.torpedoes, torpedoesLeft: match.torpedoesLeft,
      status: match.status, shipSizes: ships.map(s => s.size), shots,
      tournamentCode
    };
    if (revealShips) {
      response.ships = ships.map(s => ({
        size: s.size, orientation: s.orientation, startRow: s.startRow, startCol: s.startCol,
        hitCount: s.hitCount, sunk: s.sunk
      }));
    }
    res.json(response);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/matches/:matchId/shots (fire a shot and update match state)
app.post('/api/matches/:matchId/shots', verifyMatch, async (req, res) => {
  const match = req.match;
  if (match.status !== 'ongoing')
    return res.status(400).json({ error: 'Match is already finished' });

  const { row, col } = req.body;
  if (row === undefined || col === undefined || row < 0 || col < 0 ||
      row >= match.gridSize || col >= match.gridSize)
    return res.status(400).json({ error: 'Invalid cell coordinates' });

  try {
    const ships = await getShipsByMatch(match.id);
    let hitShip = null;
    for (const ship of ships) {
      for (let i = 0; i < ship.size; i++) {
        const r = ship.orientation === 'V' ? ship.startRow + i : ship.startRow;
        const c = ship.orientation === 'H' ? ship.startCol + i : ship.startCol;
        if (r === row && c === col) { hitShip = ship; break; }
      }
      if (hitShip) break;
    }

    const now = new Date().toISOString();
    let result, sunkShipSize = null;
    let newTorpedoesLeft = match.torpedoesLeft;
    let newHitCount, sunk;

    if (!hitShip) {
      result = 'water';
      newTorpedoesLeft -= 1;
    } else {
      newHitCount = hitShip.hitCount + 1;
      sunk = newHitCount >= hitShip.size ? 1 : 0;
      result = sunk ? 'hit_and_sunk' : 'hit';
      sunkShipSize = sunk ? hitShip.size : null;
    }


    const shotId = await createShot(match.id, row, col, result, now);
    if (!shotId) return res.status(400).json({ error: 'Cell already shot' });

    if (hitShip) {
      await updateShipHit(hitShip.id, newHitCount, sunk);
    }

    const unsunk = await countUnsunkShips(match.id);
    let matchStatus = 'ongoing';
    if (unsunk === 0) matchStatus = 'won';
    else if (newTorpedoesLeft <= 0) matchStatus = 'lost';

    await updateMatchAfterShot(match.id, newTorpedoesLeft, matchStatus, matchStatus !== 'ongoing' ? now : null);

    res.json({ result, torpedoesLeft: newTorpedoesLeft, matchStatus, sunkShipSize });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/matches/:matchId (delete a casual match)
app.delete('/api/matches/:matchId', verifyMatch, async (req, res) => {
  if (req.match.userId !== null)
    return res.status(403).json({ error: 'Only casual matches can be deleted' });
  try {
    await deleteMatch(req.match.id);
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// activate the server
app.listen(port, async () => {
  try {
    await deleteAnonymousMatches();
  } catch (err) {
    console.error('Failed to clean up anonymous matches:', err.message);
  }
  console.log(`Server listening at http://localhost:${port}`);
});
