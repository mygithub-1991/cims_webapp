import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';

interface PrivateRouteProps {
  children: React.ReactElement;
  requiredRoles?: UserRole[];
  /** backend module the page needs (see /auth/permissions); write=true needs change access */
  module?: string;
  write?: boolean;
  /** parent-portal page: only parents may open it */
  parentOnly?: boolean;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ children, requiredRoles, module, write, parentOnly }) => {
  const { isAuthenticated, hasRole, loading, can, user } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh'
      }}>
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // parents live in their own portal; staff never see it
  if (user?.role === UserRole.PARENT && !parentOnly) return <Navigate to="/my-children" replace />;
  if (parentOnly && user?.role !== UserRole.PARENT) return <Navigate to="/dashboard" replace />;
  if (module && !can(module, write)) return <Navigate to="/dashboard" replace />;

  if (requiredRoles && !hasRole(requiredRoles)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

export default PrivateRoute;
