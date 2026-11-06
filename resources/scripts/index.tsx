import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/components/App';

// Enable language support.
import './i18n';

const root = document.getElementById('app');

if (!root) {
    throw new Error('The Pterodactyl application root is missing.');
}

createRoot(root).render(<App />);
