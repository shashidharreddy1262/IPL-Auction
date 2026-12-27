import './App.css';
import GoogleSessionProvider from './app/GoogleSessionProvider';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import RoomEntryPage from './app/RoomEntryPage';
import LandingPage from './app/LandingPage';
import AuctionRoomPage from './app/AuctionRoomPage';
import RoomResultsPage from './app/RoomResultsPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<GoogleSessionProvider><Outlet /></GoogleSessionProvider>}>
          <Route path="/auction" element={<RoomEntryPage />} />
          <Route path="/room/:roomId" element={<AuctionRoomPage />} />
          <Route path="/results/:roomId" element={<RoomResultsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

