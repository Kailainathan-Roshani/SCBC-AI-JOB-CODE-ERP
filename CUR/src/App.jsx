import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout.jsx";
import { CURRoutes } from "./modules/cur/index.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import useCURUser from "./modules/cur/hooks/useCURUser.js";

function AuthGate() {
  const { loading, user: firebaseUser, error } = useAuth();
  const user = useCURUser();

  if (loading) {
    return <div className="text-center p-5">Checking portal session...</div>;
  }

  if (!firebaseUser) {
    return (
      <div className="text-center p-5">
        Please sign in through the Unified Portal.
      </div>
    );
  }

  if (!user?.role) {
    return (
      <div className="alert alert-danger m-3">
        {error ||
          "Your Unified Portal account is not authorized as active Staff or Admin."}
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/cur/*" element={<CURRoutes />} />
          <Route path="/" element={<Navigate to="/cur" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/cur" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return <AuthGate />;
}
