import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Container, Alert, Badge, Button } from 'react-bootstrap';
import LoadingSpinner from './LoadingSpinner.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import API from '../API/API.mjs';

const CELL_SIZE = 40;

function ResultPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    API.getMatch(matchId)
      .then(m => {
        if (m.status === 'ongoing') {
          navigate(`/match/${matchId}`);
          return;
        }
        setMatch(m);
      })
      .catch(() => setError('Match not found'));
  }, [matchId, navigate]);

  // Keep the latest match available to the unmount cleanup below.
  const matchRef = useRef(match);
  matchRef.current = match;

  useEffect(() => {
    return () => {
      const m = matchRef.current;
      if (m && m.status !== 'ongoing' && !m.tournamentCode)
        API.deleteMatch(matchId).catch(() => {});
    };
  }, [matchId]);

  const getCellContent = (row, col) => {
    const shot = match?.shots.find(s => s.row === row && s.col === col);
    const isShip = match?.ships?.some(ship => {
      for (let i = 0; i < ship.size; i++) {
        const r = ship.orientation === 'V' ? ship.startRow + i : ship.startRow;
        const c = ship.orientation === 'H' ? ship.startCol + i : ship.startCol;
        if (r === row && c === col) return true;
      }
      return false;
    });

    if (shot?.result === 'hit' || shot?.result === 'hit_and_sunk') return { bg: '#dc3545' };
    if (shot?.result === 'water') return { bg: '#6ea8fe' };
    if (isShip) return { bg: '#6c757d' };
    return { bg: '#e9ecef' };
  };

  if (error) return <Container className="mt-5"><ErrorAlert message={error} /></Container>;
  if (!match) return <Container className="mt-5"><LoadingSpinner /></Container>;

  return (
    <Container className="mt-4">
      <div className="text-center mb-4">
        {match.status === 'won'
          ? <Alert variant="success"><h3>🏆 You won!</h3></Alert>
          : <Alert variant="danger"><h3>💀 You Lost!</h3></Alert>
        }
        <Badge bg="secondary">Difficulty: {match.difficulty}</Badge>
        {' '}
        <Badge bg="info">Torpedoes left: {match.torpedoesLeft}</Badge>
      </div>

      <h5 className="text-center mb-3">Ships' placement</h5>

      <div style={{ overflowX: 'auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${match.gridSize}, ${CELL_SIZE}px)`,
          gap: 2,
          width: 'fit-content',
          margin: '0 auto'
        }}>
          {Array.from({ length: match.gridSize }, (_, row) =>
            Array.from({ length: match.gridSize }, (_, col) => {
              const { bg } = getCellContent(row, col);
              return (
                <div key={`${row}-${col}`} style={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  backgroundColor: bg,
                  border: '1px solid #adb5bd',
                  borderRadius: 4,
                }} />
              );
            })
          )}
        </div>
      </div>

      <div className="mt-3 d-flex gap-3 justify-content-center">
        <span>🟥 Hit</span>
        <span>🟦 Water</span>
        <span style={{color:'#6c757d'}}>⬛ Ship not found</span>
        <span>⬜ Empty</span>
      </div>

      <div className="text-center mt-4">
        <Link to="/"><Button variant="primary">Back Homepage</Button></Link>
      </div>
    </Container>
  );
}

export default ResultPage;
