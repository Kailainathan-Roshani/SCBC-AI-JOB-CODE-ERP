import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Form13Dashboard from "./pages/Form13Dashboard.jsx";
import Form13Wizard from "./pages/Form13Wizard.jsx";
import Form13View from "./pages/Form13View.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Form13Dashboard />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/form13" element={<Navigate to="/" replace />} />
        <Route path="/form13/:id" element={<Form13Wizard />} />
        <Route path="/form13/:id/view" element={<Form13View />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
