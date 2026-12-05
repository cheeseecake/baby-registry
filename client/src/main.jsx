import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import PublicApp from './PublicApp.jsx';
import AdminApp from './AdminApp.jsx';

const isAdmin = window.location.pathname.startsWith('/admin');
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isAdmin ? <AdminApp /> : <PublicApp />}
  </StrictMode>
);
