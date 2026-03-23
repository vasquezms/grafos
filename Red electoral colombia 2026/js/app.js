import { AppController } from './controller/AppController.js';

const app = new AppController();
app.init().catch(err => {
  console.error('Error al inicializar:', err);
  document.body.innerHTML = `<div style="color:#e94560;padding:2rem">
    <h2>Error al cargar la aplicación</h2>
    <p>${err.message}</p>
    <p style="color:#8892b0">Asegúrate de servir la app con un servidor local (ej: Live Server en VS Code, o <code>python -m http.server 8000</code>). Los archivos CSV no se pueden cargar con <code>file://</code>.</p>
  </div>`;
});
