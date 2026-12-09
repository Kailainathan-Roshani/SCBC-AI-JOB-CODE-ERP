import { useAuth } from '../context/AuthContext.jsx';
export default function RoleGuard({ roles = [], children }) {
  const { role, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  if (!role || (roles.length && !roles.includes(role))) return <p>Access denied.</p>;
  return children;
}