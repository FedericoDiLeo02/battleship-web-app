import { Alert } from 'react-bootstrap';

function ErrorAlert({ message }) {
  if (!message) return null;
  return <Alert variant="danger">{message}</Alert>;
}

export default ErrorAlert;
