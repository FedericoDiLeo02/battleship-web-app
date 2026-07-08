import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Container, Button, Form, Alert, Card, Row, Col } from 'react-bootstrap';
import API from '../API/API.mjs';
import ErrorAlert from './ErrorAlert.jsx';

function TournamentPage({ user }) {
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState('easy');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  if (!user) {
    return (
      <Container className="mt-5">
        <Alert variant="warning">
          Login to access tournaments. <Link to="/login">Login</Link>
        </Alert>
      </Container>
    );
  }

  const handleCreate = async () => {
    setError('');
    try {
      const { matchId } = await API.createTournament(difficulty);
      navigate(`/match/${matchId}`);
    } catch (err) {
      setError(err.message || 'Error in tournament creation');
    }
  };

  const handleJoin = async () => {
    setError('');
    if (!code.trim()) return setError('Insert tournament code');
    try {
      const { matchId } = await API.joinTournament(code.trim());
      navigate(`/match/${matchId}`);
    } catch (err) {
      setError(err.message || 'Tournament not found');
    }
  };

  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>🏆 Tournaments</h2>
        <Link to="/">← Home</Link>
      </div>

      <ErrorAlert message={error} />

      <Row>
        <Col md={6}>
          <Card className="p-4 mb-3">
            <h4>Create a new tournament</h4>
            <Form.Group className="mb-3">
              <Form.Label>Select Difficulty</Form.Label>
              <Form.Select value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                <option value="easy">Easy</option>
                <option value="intermediate">Intermediate</option>
                <option value="hard">Hard</option>
              </Form.Select>
            </Form.Group>
            <Button variant="primary" onClick={handleCreate}>
              New Tournament
            </Button>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="p-4 mb-3">
            <h4>Join a tournament</h4>
            <Form.Group className="mb-3">
              <Form.Control
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. ZHYKLE"
                onKeyDown={e => e.key === 'Enter' && handleJoin()}
              />
            </Form.Group>
            <Button variant="success" onClick={handleJoin}>
              Enter
            </Button>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default TournamentPage;