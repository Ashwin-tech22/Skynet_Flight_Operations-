import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './hooks/useAuth';
import RoleGuard from './components/RoleGuard';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SortieBoard from './pages/SortieBoard';
import SortieDetail from './pages/SortieDetail';
import TrainingForm from './pages/TrainingForm';
import AircraftReadiness from './pages/AircraftReadiness';
import AuditLogs from './pages/AuditLogs';

// Initialize React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Route */}
            <Route path="/login" element={<Login />} />

            {/* Protected routes wrapped in Layout */}
            <Route
              path="/"
              element={
                <RoleGuard isRoute={true}>
                  <Layout />
                </RoleGuard>
              }
            >
              {/* Redirect root to dashboard */}
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="sorties" element={<SortieBoard />} />
              <Route path="sorties/:id" element={<SortieDetail />} />
              
              {/* Dedicated Instructor / Admin training form */}
              <Route 
                path="sorties/:id/training" 
                element={
                  <RoleGuard allowedRoles={['INSTRUCTOR', 'ADMIN']} isRoute={true}>
                    <TrainingForm />
                  </RoleGuard>
                } 
              />
              
              <Route path="aircraft" element={<AircraftReadiness />} />
              <Route path="audit-logs" element={<AuditLogs />} />
            </Route>

            {/* Catch-all route */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
