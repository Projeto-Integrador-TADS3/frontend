import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface RequireRoleProps {
  roles: readonly string[];
}

const RequireRole = ({ roles }: RequireRoleProps) => {
  const { session } = useAuth();

  if (!session || !roles.includes(session.user.role)) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
};

export default RequireRole;
