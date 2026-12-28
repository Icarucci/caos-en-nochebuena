import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import "./estilos/index.css";
import Inicio from './Inicio.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode><Inicio /></StrictMode>,
);
