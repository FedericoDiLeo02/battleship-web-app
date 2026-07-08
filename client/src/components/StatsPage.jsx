import React, { useEffect, useState } from 'react';
import { Container, Table, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import API from '../API/API.mjs';

function StatsPage() {
  const [stats, setStats] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    API.getStats()
      .then(setStats)
      .catch(() => setError('Error loading statistics'));
  }, []);

  const difficulties = ['easy', 'intermediate', 'hard'];

  return (
    <Container className="mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>📊 All users stats</h2>
        <Link to="/">← Home</Link>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Table striped bordered hover responsive>
        <thead>
          <tr>
            <th>User</th>
            {difficulties.map(d => (
              <th key={d} colSpan={4} className="text-center text-capitalize">{d}</th>
            ))}
          </tr>
          <tr>
            <th></th>
            {difficulties.map(d => (
              <React.Fragment key={d}>
                <th>Played</th>
                <th>Victories</th>
                <th>Defeats</th>
                <th>Win %</th>
              </React.Fragment>
            ))}
          </tr>
        </thead>
        <tbody>
          {stats.map(u => (
            <tr key={u.id}>
              <td><strong>{u.username}</strong></td>
              {difficulties.map(d => {
                const s = u.stats[d];
                return s ? (
                  <React.Fragment key={d}>
                    <td>{s.played}</td>
                    <td className="text-success">{s.won}</td>
                    <td className="text-danger">{s.lost}</td>
                    <td>{s.winPercentage}%</td>
                  </React.Fragment>
                ) : (
                  <React.Fragment key={d}>
                    <td>-</td>
                    <td>-</td>
                    <td>-</td>
                    <td>-</td>
                  </React.Fragment>
                );
              })}
            </tr>
          ))}
        </tbody>
      </Table>
    </Container>
  );
}

export default StatsPage;