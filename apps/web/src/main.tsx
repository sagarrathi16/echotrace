import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root');
// No StrictMode: it double-mounts effects, which would spawn (and tear down) extra Workers.
createRoot(container).render(<App />);
