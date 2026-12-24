import '@fontsource-variable/rubik';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { loadBackend } from './backend';
import './styles.css';

const root = createRoot(document.getElementById('root')!);

loadBackend()
  .then((backend) =>
    root.render(
      <StrictMode>
        <App backend={backend} />
      </StrictMode>,
    ),
  )
  .catch((error) => {
    console.error(error);
    root.render(<p className="splash">No se pudo cargar la página. Revisa tu conexión y vuelve a abrirla.</p>);
  });
