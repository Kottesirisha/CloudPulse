import { Navigate, Route, Routes } from 'react-router-dom';
import About from './pages/About.jsx';
import Dashboard from './pages/Dashboard.jsx';
import DependencyMap from './pages/DependencyMap.jsx';
import FailureSimulator from './pages/FailureSimulator.jsx';
import ServiceManager from './pages/ServiceManager.jsx';
import SimulationHistory from './pages/SimulationHistory.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/services" element={<ServiceManager />} />
      <Route path="/dependency-map" element={<DependencyMap />} />
      <Route path="/simulator" element={<FailureSimulator />} />
      <Route path="/history" element={<SimulationHistory />} />
      <Route path="/about" element={<About />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
