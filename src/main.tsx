import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/fonts.css';
import './styles/app.css';
import './styles/looks.css';
import './styles/folder-card.css';
import './styles/pick.css';
import './styles/ideas.css';
import { App } from './App';
import { moveToLatestVersion } from './lib/latestVersion';

void moveToLatestVersion();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
