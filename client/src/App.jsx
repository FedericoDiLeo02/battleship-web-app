import { Routes, Route, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import HomePage from './components/HomePage.jsx';
import LoginPage from './components/LoginPage.jsx';
import MatchPage from './components/MatchPage.jsx';
import ResultPage from './components/ResultPage.jsx';
import TournamentPage from './components/TournamentPage.jsx';
import StatsPage from './components/StatsPage.jsx';
import NotFoundPage from './components/NotFoundPage.jsx';
import NavBar from './components/NavBar.jsx';
import API from './API/API.mjs';

function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  // Effect to restore the session (if any) when the app loads
  useEffect(() => {
    API.checkSession()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  // Handler for the login action
  const handleLogin = async (username, password) => {
    const loggedUser = await API.doLogin(username, password);
    setUser(loggedUser);
    navigate('/');
  };

  // Handler for the logout action
  const handleLogout = async () => {
    await API.doLogout();
    setUser(null);
    navigate('/');
  };

  return (
    <>
      <NavBar user={user} onLogout={handleLogout} />
      <Routes>
        <Route path="/"                      element={<HomePage user={user} />} />
        <Route path="/login"                 element={<LoginPage onLogin={handleLogin} />} />
        <Route path="/match/:matchId"        element={<MatchPage />} />
        <Route path="/match/:matchId/result" element={<ResultPage />} />
        <Route path="/tournament"            element={<TournamentPage user={user} />} />
        <Route path="/stats"                 element={<StatsPage />} />
        <Route path="*"                      element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default App;
