import './App.css';
import GoogleSessionProvider from './app/GoogleSessionProvider';
import { createBrowserRouter, createRoutesFromElements, Outlet, Route, RouterProvider } from 'react-router-dom';
import RoomEntryPage from './app/RoomEntryPage';
import TeamsPreview from './app/TeamsPreview';
import LandingPage from './app/LandingPage';
import AuctionRoomPage from './app/AuctionRoomPage';
import ResultsEntryPage from './app/ResultsEntryPage';
import RoomResultsPage from './app/RoomResultsPage';

const router = createBrowserRouter(createRoutesFromElements(
  <>
    <Route path="/" element={<LandingPage />} />
    <Route path="/auction/preview" element={<TeamsPreview />} />
    <Route element={<GoogleSessionProvider><Outlet /></GoogleSessionProvider>}>
      <Route path="/auction" element={<RoomEntryPage />} />
      <Route path="/room/:roomId" element={<AuctionRoomPage />} />
      <Route path="/leaderboard" element={<ResultsEntryPage page="leaderboard" />} />
      <Route path="/team-management" element={<ResultsEntryPage page="team-management" />} />
      <Route path="/leaderboard/:roomId" element={<RoomResultsPage page="leaderboard" />} />
      <Route path="/team-management/:roomId" element={<RoomResultsPage page="team-management" />} />
      <Route path="/results/:roomId" element={<RoomResultsPage />} />
    </Route>
  </>
));

function App() {
  return <RouterProvider router={router} />;
}

export default App;
