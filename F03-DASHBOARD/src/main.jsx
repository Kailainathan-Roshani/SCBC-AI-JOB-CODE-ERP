import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css'; // the supplied design system – unchanged
import './styles/app.css'; // extensions for the staff dashboard
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
