import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  fallback?: React.ReactNode;
  isRoute?: boolean;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  allowedRoles,
  fallback = null,
  isRoute = false,
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return isRoute ? <Navigate to="/login" replace /> : null;
  }

  // Authenticated, check role
  const hasAccess = !allowedRoles || allowedRoles.includes(user.role) || user.role === 'ADMIN';

  if (!hasAccess) {
    if (isRoute) {
      // Redirect routes to dashboard if unauthorized
      return <Navigate to="/dashboard" replace />;
    }
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

export default RoleGuard;
