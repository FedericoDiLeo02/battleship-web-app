import { Link } from 'react-router-dom';
import { Navbar, Nav, Container, Button, OverlayTrigger, Popover } from 'react-bootstrap';

// Popover with the game rules
const rulesPopover = (
  <Popover id="rules-popover" style={{ maxWidth: 360 }}>
    <Popover.Header as="h3">How to Play</Popover.Header>
    <Popover.Body>
      <ul className="mb-0 ps-3">
        <li>Sink all the server's hidden ships by firing torpedoes at the cells of the grid.</li>
        <li>Grid size, number and sizes of the ships depend on the difficulty (Easy / Intermediate / Hard).</li>
        <li>💧 <strong>Water</strong>: you lose one torpedo. 💥 <strong>Hit</strong> / <strong>Hit &amp; sunk</strong>: no torpedo lost.</li>
        <li>You <strong>win</strong> when every ship is sunk, you <strong>lose</strong> when you run out of torpedoes.</li>
        <li><strong>Casual</strong> (guest): a single match, not saved. <strong>Tournament</strong> (logged in): play a shared grid via a code, results are saved in your statistics.</li>
      </ul>
    </Popover.Body>
  </Popover>
);

function NavBar({ user, onLogout }) {
  return (
    <Navbar bg="dark" variant="dark" expand="lg">
      <Container>
        <Navbar.Brand as={Link} to="/">Sea Gambit</Navbar.Brand>
        <Navbar.Toggle />
        <Navbar.Collapse>
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/">Home</Nav.Link>
            <Nav.Link as={Link} to="/stats">Statistics</Nav.Link>
            <OverlayTrigger trigger={['hover', 'focus']} placement="bottom" overlay={rulesPopover}>
              <Nav.Link as="span" style={{ cursor: 'pointer' }}>How to Play</Nav.Link>
            </OverlayTrigger>
          </Nav>
          <Nav>
            {user ? (
              <>
                <Navbar.Text className="me-3"><strong>{user.name}</strong></Navbar.Text>
                <Button variant="outline-light" size="sm" onClick={onLogout}>Logout</Button>
              </>
            ) : (
              <Nav.Link as={Link} to="/login">Login</Nav.Link>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavBar;
