import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Container, Alert, Badge, Button, Spinner } from 'react-bootstrap';
import LoadingSpinner from './LoadingSpinner.jsx';
import ErrorAlert from './ErrorAlert.jsx';
import API from '../API/API.mjs';

const CELL_SIZE = 40;
const POLL_INTERVAL = 3000; // ms

function ResultPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [error, setError] = useState('');
  const pollRef = useRef(null);

  const fetchMatch = useCallback(() => {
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

  // Initial load
  useEffect(() => {
    fetchMatch();
  }, [fetchMatch]);

  // If the match is finished but the ships aren't visible yet (tournament not
  // yet finished by all participants), keep polling until they arrive.
  useEffect(() => {
    const waitingForOthers = match && match.status !== 'ongoing' && !match.ships;

    if (waitingForOthers) {
      pollRef.current = setInterval(fetchMatch, POLL_INTERVAL);
    }

    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [match, fetchMatch]);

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

  const waitingForOthers = match.status !== 'ongoing' && !match.ships;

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

      {waitingForOthers ? (
        <div className="text-center my-5">
          <Spinner animation="border" role="status" className="mb-3" />
          <h5>Please wait, other players haven't finished their match yet...</h5>
          <p className="text-muted">
            Ships' placement will be revealed as soon as everyone in the tournament is done.
          </p>
        </div>
      ) : (
        <>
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
        </>
      )}

      <div className="text-center mt-4">
        <Link to="/"><Button variant="primary">Back Homepage</Button></Link>
      </div>
    </Container>
  );
}

export default ResultPage;