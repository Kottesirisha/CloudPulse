import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import LoadingSpinner from './components/LoadingSpinner.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const ServiceManager = lazy(() => import('./pages/ServiceManager.jsx'));
const DependencyMap = lazy(() => import('./pages/DependencyMap.jsx'));
const FailureSimulator = lazy(() => import('./pages/FailureSimulator.jsx'));
const SimulationHistory = lazy(() => import('./pages/SimulationHistory.jsx'));
const About = lazy(() => import('./pages/About.jsx'));

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
          <LoadingSpinner label="Loading page..." />
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/services" element={<ServiceManager />} />
        <Route path="/dependency-map" element={<DependencyMap />} />
        <Route path="/simulator" element={<FailureSimulator />} />
        <Route path="/history" element={<SimulationHistory />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
