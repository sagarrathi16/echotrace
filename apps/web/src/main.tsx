import '@fontsource-variable/anybody/wdth.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/jetbrains-mono';
import { MotionConfig } from 'motion/react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/site.css';
import './styles/console.css';
import './styles/workspace.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root');
// No StrictMode: it double-mounts effects, which would spawn (and tear down) extra Workers.
// `reducedMotion="user"` turns off transform and layout animation when the OS asks for less motion.
createRoot(container).render(
    <MotionConfig reducedMotion="user">
        <App />
    </MotionConfig>,
);