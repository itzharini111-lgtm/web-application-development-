
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

const root = createRoot(document.getElementById('root'));

root.render(
  <div style={{ padding: '30px', color: 'black', background: 'white' }}>
    <h1>CampusPool React is working!</h1>
    <p>If you can see this, React is mounting successfully.</p>
  </div>
);
