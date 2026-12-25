import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles.css';

// 請瀏覽器不要在空間不足時自動清除進度;被拒絕也不影響使用
void navigator.storage?.persist?.();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
