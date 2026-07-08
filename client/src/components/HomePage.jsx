import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Container, Button, Card, Row, Col, Table, Badge } from 'react-bootstrap';
import ErrorAlert from './ErrorAlert.jsx';
import API from '../API/API.mjs';

function HomePage({ user }) {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      API.getUserMatches()
        .then(setMatches)
        .catch(() => {});
    }
  }, [user]);

  const handleCasual = async (difficulty) => {
    setError('');
    try {
      const { matchId } = await API.createCasualMatch(difficulty);
      navigate(`/match/${matchId}`);
    } catch (err) {
      setError(err.message || 'Error match creation');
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
        {user && (
          <Col>
            <Card className="p-4">
              <h3>Tournament</h3>
              <Button variant="primary" onClick={() => navigate('/tournament')}>
                Enter or Create
              </Button>
            </Card>
          </Col>
        )}
      </Row>

      <Link to="/stats" style={{ fontSize: '1.25rem' }}>📊 All users stats</Link>

      {user && matches.length > 0 && (
        <Card className="p-4 mt-4">
          <h4>Your Games</h4>
          <Table striped hover responsive className="mt-2">
            <thead>
              <tr>
                <th>#</th>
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
                  <td>{m.id}</td>
                  <td className="text-capitalize">{m.difficulty}</td>
                  <td>
                    <Badge bg={m.status === 'won' ? 'success' : m.status === 'lost' ? 'danger' : 'warning'}>
                      {m.status === 'won' ? '🏆 Victory' : m.status === 'lost' ? '💀 Lost' : '⏳ Not Finished'}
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
