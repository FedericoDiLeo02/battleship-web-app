import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Form, Button, Card } from 'react-bootstrap';
import ErrorAlert from './ErrorAlert.jsx';

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    try {
      await onLogin(username, password);
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    }
  };

  return (
    <Container className="mt-5" style={{ maxWidth: 400 }}>
      <Card className="p-4 shadow-sm">
        <h2 className="mb-4 text-center">Login</h2>
        <ErrorAlert message={error} />
        <Form.Group className="mb-3">
          <Form.Label>Username</Form.Label>
          <Form.Control
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="Username"
          />
        </Form.Group>
        <Form.Group className="mb-4">
          <Form.Label>Password</Form.Label>
          <Form.Control
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password"
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
          />
        </Form.Group>
        <Button variant="primary" className="w-100" onClick={handleLogin}>
          Login
        </Button>
        <div className="text-center mt-3">
          <Link to="/">Back Homepage</Link>
        </div>
      </Card>
    </Container>
  );
}

export default LoginPage;
