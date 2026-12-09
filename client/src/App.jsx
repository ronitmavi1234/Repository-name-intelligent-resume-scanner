import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Rankings from './pages/Rankings';
import AdminDashboard from './pages/AdminDashboard';
import OptimizeResume from './pages/OptimizeResume';
import HeatmapPage from './pages/HeatmapPage';
import RoadmapPage from './pages/RoadmapPage';

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/heatmap" element={<HeatmapPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/optimize" element={<OptimizeResume />} />
        <Route path="/rankings" element={<Rankings />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </div>
  );
}

export default App;

