import dayjs from 'dayjs';

function User(id, username, name) {
  this.id = id;
  this.username = username;
  this.name = name;
}

function Match(id, userId, tournamentId, difficulty, gridSize, torpedoes, torpedoesLeft, status, startedAt, endedAt) {
  this.id = id;
  this.userId = userId;
  this.tournamentId = tournamentId;
  this.difficulty = difficulty;
  this.gridSize = gridSize;
  this.torpedoes = torpedoes;
  this.torpedoesLeft = torpedoesLeft;
  this.status = status;
  this.startedAt = dayjs(startedAt);
  this.endedAt = dayjs(endedAt);
}

function Ship(id, matchId, size, orientation, startRow, startCol, hitCount, sunk) {
  this.id = id;
  this.matchId = matchId;
  this.size = size;
  this.orientation = orientation;
  this.startRow = startRow;
  this.startCol = startCol;
  this.hitCount = hitCount;
  this.sunk = sunk;
}

function Tournament(id, code, difficulty, gridSize, creatorId, createdAt) {
  this.id = id;
  this.code = code;
  this.difficulty = difficulty;
  this.gridSize = gridSize;
  this.creatorId = creatorId;
  this.createdAt = dayjs(createdAt);
}

export { User, Match, Ship, Tournament };