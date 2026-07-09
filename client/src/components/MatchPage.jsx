import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Alert, Badge } from 'react-bootstrap';
import LoadingSpinner from './LoadingSpinner.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import API from '../API/API.mjs';

const CELL_SIZE = 40;

const COLORS = {
  empty: '#e9ecef',
  water: '#6ea8fe',
  hit: '#ff8800',
  hit_and_sunk: '#dc3545',
};


function MatchPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    API.getMatch(matchId)
      .then(setMatch)
      .catch(() => setError('Match not found'));
  }, [matchId]);

  const matchRef = useRef(match);
  matchRef.current = match;

  useEffect(() => {
    return () => {
      const m = matchRef.current;
      if (m && m.status === 'ongoing' && !m.tournamentCode)
        API.deleteMatch(matchId).catch(() => {});
    };
  }, [matchId]);

  const handleShot = async (row, col) => {
    if (!match || match.status !== 'ongoing') return;

    // Cell already shot
    const already = match.shots.find(s => s.row === row && s.col === col);
    if (already) return;

    try {
      const { result, torpedoesLeft, matchStatus, sunkShipSize } = await API.shootMatch(matchId, row, col);

      if (result === 'water') setMessage('💧 Water!');
      else if (result === 'hit') setMessage('💥 Hit!');
      else if (result === 'hit_and_sunk') setMessage(`💥 Hit and sunk! (ship of ${sunkShipSize})`);

      // Update match state
      setMatch(prev => ({
        ...prev,
        torpedoesLeft,
        status: matchStatus,
        shots: [...prev.shots, { row, col, result }]
      }));

      if (matchStatus !== 'ongoing') {
        setTimeout(() => navigate(`/match/${matchId}/result`), 1500);
      }
    } catch (err) {
      setError(err.message || 'Error');
    }
  };

  const getCellColor = (row, col) => {
    const shot = match?.shots.find(s => s.row === row && s.col === col);
    if (!shot) return COLORS.empty;
    return COLORS[shot.result] || COLORS.empty;
  };

  if (error) return <Container className="mt-5"><ErrorAlert message={error} /></Container>;
  if (!match) return <Container className="mt-5"><LoadingSpinner /></Container>;
  
  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Match #{matchId}</h2>
        <div>
          <Badge bg="info" className="me-2">Difficulty: {match.difficulty}</Badge>
          <Badge bg={match.torpedoesLeft > 10 ? 'success' : 'danger'}>
            🚀 Torpedoes: {match.torpedoesLeft}
          </Badge>
          {match.tournamentCode && (
            <Badge bg="warning" text="dark" className="ms-2">
              Tournament Code: <strong>{match.tournamentCode}</strong>
            </Badge>
          )}
        </div>
      </div>

      <p className="text-muted mb-1">
        Ships to find: {[...match.shipSizes].sort((a,b) => b-a).join(', ')}
      </p>

      {message && <Alert variant="info" className="py-2">{message}</Alert>}

      {/* Grid */}
      <div style={{ overflowX: 'auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${match.gridSize}, ${CELL_SIZE}px)`,
          gap: 2,
          width: 'fit-content',
          margin: '0 auto'
        }}>
          {Array.from({ length: match.gridSize }, (_, row) =>
            Array.from({ length: match.gridSize }, (_, col) => (
              <div
                key={`${row}-${col}`}
                onClick={() => handleShot(row, col)}
                style={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  backgroundColor: getCellColor(row, col),
                  border: '1px solid #adb5bd',
                  borderRadius: 4,
                  cursor: match.status === 'ongoing' ? 'pointer' : 'default',
                  transition: 'background-color 0.2s'
                }}
              />
            ))
          )}
        </div>
      </div>

      <div className="mt-3 d-flex gap-3">
        <span>⬜ Empty</span>
        <span style={{color: COLORS.water}}>🟦 Water</span>
        <span style={{color: COLORS.hit}}>🟧 Hit</span>
        <span style={{color: COLORS.hit_and_sunk}}>🟥 Hit and sunk</span>
      </div>
    </Container>
  );
}

export default MatchPage;