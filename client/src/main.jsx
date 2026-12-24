import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/anek-latin/standard.css';
import '@fontsource/red-hat-mono/400.css';
import '@fontsource/red-hat-mono/600.css';
import './styles.css';
import App from './App.jsx';
import Crash from './ui/Crash.jsx';

createRoot(document.getElementById('root')).render(<StrictMode><Crash><BrowserRouter><App /></BrowserRouter></Crash></StrictMode>);
