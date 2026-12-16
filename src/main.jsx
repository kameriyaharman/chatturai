import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './v2.css';
import './variants.css';
import './v5.css';
import './home3d.css';
import './home3dx.css';

const root = document.getElementById('root');
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Pages are prerendered to static HTML at build time (SEO + instant first paint); hydrate them.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
