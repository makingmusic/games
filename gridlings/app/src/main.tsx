import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { SiteHome } from './components/SiteHome';
import './styles.css';
import './site-home.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiteHome />
    <App />
  </StrictMode>,
);
