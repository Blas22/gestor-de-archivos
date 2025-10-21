const express = require('express');
const path = require('path');
const session = require('express-session');
const db = require('./database.js'); // Importamos nuestra conexión a la BD

const app = express();
const PORT = 3000;

// --- Middlewares ---
// Para poder leer JSON y datos de formularios
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
 
 // Log simple request info to help debug static file serving issues
 app.use((req, res, next) => {
     console.log(new Date().toISOString(), req.method, req.path);
     next();
 });

// Configuración de la sesión
app.use(session({
    secret: 'un-secreto-muy-secreto', // Cambia esto por una cadena aleatoria
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // Poner en 'true' si usas HTTPS
}));

// Servir archivos estáticos (HTML, CSS, JS del cliente)
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'views')));
 
 // Si alguien abre la raíz, servir directamente la página de registro
 app.get('/', (req, res) => {
     res.sendFile(path.join(__dirname, 'views', 'register.html'));
 });

// --- Rutas (API Endpoints) ---
const userRoutes = require('./routes/userRoutes');
const fileRoutes = require('./routes/fileRoutes');
app.use('/api/users', userRoutes);
app.use('/api/files', fileRoutes);

// --- Iniciar el servidor ---
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});