import { createRoot } from 'react-dom/client';
import App from './app/App.tsx';
import { noInspect } from './app/lib/noInspect';
import './styles/index.css';

if (window.top !== window.self) {
  // Begona sayt bizni ko'rinmas ramkaga solib, odamlarga bilmasdan tugma bostira olmasin
  document.body.textContent = '';
} else {
  if (import.meta.env.PROD) noInspect();
  createRoot(document.getElementById('root')!).render(<App />);
  // Yuklanish ekrani
  const hide = () => window.setTimeout(() => document.getElementById('loading')?.classList.add('hidden'), 500);
  if (document.readyState === 'complete') hide();
  else window.addEventListener('load', hide);
}
