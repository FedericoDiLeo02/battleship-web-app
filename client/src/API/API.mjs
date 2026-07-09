const SERVER_URL = 'http://localhost:3001';

async function throwApiError(response, fallback) {
  const body = await response.json().catch(() => ({}));
  throw new Error(body.error || fallback);
}

// AUTH

// Function to log in the user
const doLogin = async (username, password) => {
  const response = await fetch(`${SERVER_URL}/api/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
    credentials: 'include'
  });

  if (response.ok) return await response.json();
  await throwApiError(response, 'Login failed');
};

// Function to log out the user
const doLogout = async () => {
  const response = await fetch(`${SERVER_URL}/api/sessions/current`, {
    method: 'DELETE',
    credentials: 'include'
  });

  if (!response.ok) throw new Error('Logout failed');
};

// Function to retrieve the currently logged-in user, or null if not authenticated
const checkSession = async () => {
  const response = await fetch(`${SERVER_URL}/api/sessions/current`, {
    credentials: 'include'
  });

  if (response.ok) return await response.json();
  return null;
};

// MATCHES

// Function to retrieve the match history of the logged-in user
const getUserMatches = async () => {
  try {
    const response = await fetch(`${SERVER_URL}/api/matches`, { credentials: 'include' });

    if (response.ok) return await response.json();
    await throwApiError(response, 'Error fetching matches');
  } catch (ex) {
    if (ex instanceof Error) throw ex;
    throw new Error('Network error', { cause: ex });
  }
};

// Function to create a new casual match with randomly placed ships
const createCasualMatch = async (difficulty) => {
  try {
    const response = await fetch(`${SERVER_URL}/api/matches/casual`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty }),
      credentials: 'include'
    });

    if (response.ok) return await response.json();
    await throwApiError(response, 'Error creating match');
  } catch (ex) {
    if (ex instanceof Error) throw ex;
    throw new Error('Network error', { cause: ex });
  }
};

// Function to retrieve the state of a match (shots, torpedoes left, ships if revealable)
const getMatch = async (matchId) => {
  try {
    const response = await fetch(`${SERVER_URL}/api/matches/${matchId}`, { credentials: 'include' });

    if (response.ok) return await response.json();
    await throwApiError(response, 'Match not found');
  } catch (ex) {
    if (ex instanceof Error) throw ex;
    throw new Error('Network error', { cause: ex });
  }
};

// Function to fire a shot at the given cell
const shootMatch = async (matchId, row, col) => {
  try {
    const response = await fetch(`${SERVER_URL}/api/matches/${matchId}/shots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ row, col }),
      credentials: 'include'
    });

    if (response.ok) return await response.json();
    await throwApiError(response, 'Error registering shot');
  } catch (ex) {
    if (ex instanceof Error) throw ex;
    throw new Error('Network error', { cause: ex });
  }
};

// Function to delete a casual match
const deleteMatch = async (matchId) => {
  const response = await fetch(`${SERVER_URL}/api/matches/${matchId}`, {
    method: 'DELETE',
    credentials: 'include'
  });
  
  if (!response.ok && response.status !== 404)
    await throwApiError(response, 'Error deleting match');
};

// TOURNAMENTS

// Function to create a new tournament and its first match
const createTournament = async (difficulty) => {
  try {
    const response = await fetch(`${SERVER_URL}/api/tournaments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty }),
      credentials: 'include'
    });

    if (response.ok) return await response.json();
    await throwApiError(response, 'Error in tournament creation');
  } catch (ex) {
    if (ex instanceof Error) throw ex;
    throw new Error('Network error', { cause: ex });
  }
};

// Function to join an existing tournament using its code
const joinTournament = async (code) => {
  try {
    const response = await fetch(`${SERVER_URL}/api/tournaments/${code}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
      credentials: 'include'
    });

    if (response.ok) return await response.json();
    await throwApiError(response, 'Tournament not found');
  } catch (ex) {
    if (ex instanceof Error) throw ex;
    throw new Error('Network error', { cause: ex });
  }
};

// STATS

// Function to retrieve global stats for all registered users
const getStats = async () => {
  try {
    const response = await fetch(`${SERVER_URL}/api/stats`);

    if (response.ok) return await response.json();
    await throwApiError(response, 'Error fetching stats');
  } catch (ex) {
    if (ex instanceof Error) throw ex;
    throw new Error('Network error', { cause: ex });
  }
};

const API = {
  doLogin, doLogout, checkSession,
  getUserMatches, createCasualMatch, getMatch, shootMatch, deleteMatch,
  createTournament, joinTournament,
  getStats
};

export default API;
