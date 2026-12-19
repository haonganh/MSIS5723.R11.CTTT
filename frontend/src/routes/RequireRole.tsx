import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getHomePathForRole, useAuth } from '@/auth/useAuth';
import type { UserRole } from '@/types/contracts';

interface RequireRoleProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function RequireRole({ allowedRoles, children }: RequireRoleProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F2] px-4">
        <div className="rc-card px-8 py-6 text-center text-[#5C706A]">
          Restoring session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return <>{children}</>;
}
