import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Container, Button, Card, Row, Col, Table, Badge, Form } from 'react-bootstrap';
import ErrorAlert from './ErrorAlert.jsx';
import API from '../API/API.mjs';

function HomePage({ user }) {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');
  const [joinCode, setJoinCode] = useState('');

  // Load the logged-in user's match history (only tournament matches are saved)
  useEffect(() => {
    if (user) {
      API.getUserMatches()
        .then(setMatches)
        .catch(() => {});
    }
  }, [user]);

  // Anonymous user: start a casual (unsaved) match
  const handleCasual = async (difficulty) => {
    setError('');
    try {
      const { matchId } = await API.createCasualMatch(difficulty);
      navigate(`/match/${matchId}`);
    } catch (err) {
      setError(err.message || 'Error match creation');
    }
  };

  // Logged-in user: create a new tournament
  const handleCreateTournament = async (difficulty) => {
    setError('');
    try {
      const { matchId } = await API.createTournament(difficulty);
      navigate(`/match/${matchId}`);
    } catch (err) {
      setError(err.message || 'Error tournament creation');
    }
  };

  // Logged-in user: join an existing tournament by code
  const handleJoinTournament = async () => {
    setError('');
    if (!joinCode.trim()) return setError('Insert a tournament code');
    try {
      const { matchId } = await API.joinTournament(joinCode.trim());
      navigate(`/match/${matchId}`);
    } catch (err) {
      setError(err.message || 'Tournament not found');
    }
  };

  return (
    <Container className="mt-5">
      <div className="mb-4 text-center">
        <h1 style={{ color: '#0d6efd', fontSize: '3.5rem', fontWeight: 'bold' }}>
           Sea Gambit
        </h1>
      </div>

      <ErrorAlert message={error} />

      {user ? (
        <Row className="mb-4">
          <Col md={6}>
            <Card className="p-4 h-100">
              <h3>Create a Tournament</h3>
              <div className="d-flex gap-2 justify-content-center">
                <Button variant="success" onClick={() => handleCreateTournament('easy')}>Easy</Button>
                <Button variant="warning" onClick={() => handleCreateTournament('intermediate')}>Intermediate</Button>
                <Button variant="danger" onClick={() => handleCreateTournament('hard')}>Hard</Button>
              </div>
            </Card>
          </Col>
          <Col md={6}>
            <Card className="p-4 h-100">
              <h3>Join a Tournament</h3>
              <Form.Control
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. ZHYKLE"
                onKeyDown={e => e.key === 'Enter' && handleJoinTournament()}
              />
              <Button variant="primary" className="mt-2" onClick={handleJoinTournament}>
                Enter
              </Button>
            </Card>
          </Col>
        </Row>
      ) : (
        <Row className="mb-4">
          <Col>
            <Card className="p-4">
              <h3>Casual Game</h3>
              <div className="d-flex gap-2 justify-content-center">
                <Button variant="success" onClick={() => handleCasual('easy')}>Easy</Button>
                <Button variant="warning" onClick={() => handleCasual('intermediate')}>Intermediate</Button>
                <Button variant="danger" onClick={() => handleCasual('hard')}>Hard</Button>
              </div>
            </Card>
          </Col>
        </Row>
      )}

      <Link to="/stats" style={{ fontSize: '1.25rem' }}>📊 All users stats</Link>

      {user && matches.length > 0 && (
        <Card className="p-4 mt-4">
          <h4>Your Games</h4>
          <Table striped hover responsive className="mt-2">
            <thead>
              <tr>
                <th>Tournament</th>
                <th>Difficulty</th>
                <th>Status</th>
                <th>Torpedoes left</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {matches.map(m => (
                <tr key={m.id}>
                  <td>{m.tournamentCode}</td>
                  <td className="text-capitalize">{m.difficulty}</td>
                  <td>
                    <Badge bg={m.status === 'won' ? 'success' : m.status === 'lost' ? 'danger' : 'warning'}>
                      {m.status === 'won' ? '🏆 Victory' : m.status === 'lost' ? '💀 Defeat' : '⏳ Not Finished'}
                    </Badge>
                  </td>
                  <td>{m.torpedoesLeft}</td>
                  <td>{new Date(m.startedAt).toLocaleDateString('it-IT')}</td>
                  <td>
                    {m.status !== 'ongoing'
                      ? <Link to={`/match/${m.id}/result`}><Button size="sm" variant="outline-primary">Result</Button></Link>
                      : <Link to={`/match/${m.id}`}><Button size="sm" variant="outline-warning">Continue</Button></Link>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </Container>
  );
}

export default HomePage;
