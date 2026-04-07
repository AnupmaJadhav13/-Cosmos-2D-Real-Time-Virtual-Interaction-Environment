/**
 * App.jsx
 * Root component. Shows login screen or main game based on connection state.
 */

import { useState } from 'react';
import { useSocket } from './hooks/useSocket';
import LoginScreen from './components/LoginScreen';
import CosmosWorld from './components/CosmosWorld';

const App = () => {
  const [hasJoined, setHasJoined] = useState(false);

  const socketState = useSocket();
  const { connect, error } = socketState;

  const handleJoin = (username, color) => {
    connect(username, color);
    setHasJoined(true);
  };

  if (!hasJoined) {
    return <LoginScreen onJoin={handleJoin} error={error} />;
  }

  return <CosmosWorld {...socketState} />;
};

export default App;
