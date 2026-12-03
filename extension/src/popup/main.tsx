import React from 'react';
import ReactDOM from 'react-dom/client';
import '../../../frontend/theme/tokens.css';
import '../../../frontend/theme/components.css';
import './popup.css';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
