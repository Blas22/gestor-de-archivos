# Gestor de Archivos (simple)

Pequeña aplicación Node/Express para registro/login, subida, listado, descarga y eliminación de archivos usando SQLite y almacenamiento en disco.

## Estructura principal

- `server.js` – servidor Express y configuración principal
- `database.js` – inicializa la base de datos SQLite (`database.db`)
- `controllers/` – lógica de usuarios y archivos
- `routes/` – rutas de la API
- `views/` – páginas estáticas HTML (registro, login, dashboard)
- `public/` – assets públicos (CSS, JS). `public/js/dashboard.js` contiene la lógica del frontend para el dashboard
- `uploads/` – carpeta donde se guardan los archivos subidos (se crea automáticamente)

## Requisitos

- Node.js 16+ (recomendado)
- npm

## Instalación

Desde la carpeta del proyecto:

```powershell
Set-Location C:\Users\orten\Desktop\gestor-archivos
npm install
```

## Ejecutar

Inicia el servidor:

```powershell
node server.js
```

El servidor corre en http://localhost:3000 por defecto.

### Desarrollo (opcional)

Para reinicio automático del servidor al cambiar archivos, instala `nodemon` y añade un script:

```powershell
npm install --save-dev nodemon
# package.json
# "scripts": { "start": "node server.js", "dev": "nodemon server.js" }

# Ejecutar en dev
npm run dev
```

Si quieres recarga automática del navegador puedes usar `browser-sync` en paralelo (opcional).

## Páginas disponibles (frontend)

- `http://localhost:3000/register.html` – Registrar nuevo usuario
- `http://localhost:3000/login.html` – Iniciar sesión
- `http://localhost:3000/dashboard.html` – Dashboard (subida/listado/abrir/eliminar archivos)

> Nota: las páginas están en `views/` y se sirven como archivos estáticos.

## API (endpoints principales)

Usuarios
- POST `/api/users/register` — body JSON { username, password }
- POST `/api/users/login` — body JSON { username, password } (genera sesión)
- GET `/api/users/logout` — cierra sesión (redirige a /login.html)
- GET `/api/users/check-auth` — devuelve user si hay sesión activa

Archivos
- POST `/api/files/upload` — multipart/form-data, campo `file` (requiere sesión activa)
- GET `/api/files` — lista archivos del usuario autenticado (requiere sesión)
- GET `/api/files/:id/download` — descarga el archivo (solo propietario)
- DELETE `/api/files/:id` — elimina el archivo (solo propietario)

## Cómo funciona la subida (frontend)

- En `views/dashboard.html` hay un formulario con `enctype="multipart/form-data"` y un input file con `name="file"`.
- El frontend (`public/js/dashboard.js`) soporta:
  - Click en el recuadro para abrir el selector de archivos
  - Drag & drop para soltar archivos
  - Envío via `fetch()` para subir sin recargar

## Control de archivos y permisos

- Los archivos se guardan en disco en la carpeta `uploads/` con un nombre único (timestamp + random + originalname).
- Se almacena un registro en la tabla `files` con `user_id`, `original_name` y `stored_name`.
- Las rutas de descarga y borrado verifican que el `req.session.user.id` sea el propietario del archivo.

## Verificar que todo funcione

1. Inicia el servidor:

```powershell
node server.js
```

2. Abre en el navegador `http://localhost:3000/register.html` y crea un usuario.
3. Inicia sesión en `http://localhost:3000/login.html`.
4. Ve a `http://localhost:3000/dashboard.html` y prueba subir un archivo (click o arrastrar).
5. En el dashboard deberías ver la lista de archivos con botones "Abrir" y "Eliminar".

Si la subida no funciona desde el navegador, revisa la consola (F12 → Console) y la pestaña Network para ver la petición a `/api/files/upload`.

## Problemas comunes y soluciones

- "Cannot GET /register.html" o archivos estáticos no encontrados:
  - Asegúrate de arrancar `node server.js` desde la carpeta raíz del proyecto.
  - Verifica que `views/register.html` existe y que `express.static` esté configurado (en `server.js`).
  - Limpia cache del navegador (Ctrl+F5) o abre DevTools → Network → "Disable cache" y recarga.

- No se abre el selector de archivos al hacer click en el recuadro:
  - Asegúrate de que `public/js/dashboard.js` se está cargando (abre DevTools → Network y busca `/js/dashboard.js`).
  - Mira en la consola del navegador errores de JS.

- Errores de permisos al guardar archivos:
  - Asegúrate de que el proceso Node tenga permisos de escritura en la carpeta del proyecto.

## Seguridad y notas

- Actualmente la secret de sesión está en `server.js` como texto plano (`secret: 'un-secreto-muy-secreto'`). Cambia esto en producción por una variable de entorno segura.
- Considera usar HTTPS en producción y configurar `cookie.secure = true`.
- Valida tipos y tamaños de archivo si el servicio queda público.

- Los nombres de usuario son únicos sin distinguir mayúsculas/minúsculas (case-insensitive). Intentos de registrar un usuario con el mismo nombre (por ejemplo `Alice` y `alice`) devolverán un error 409.
 
- Reglas de validación al registrarse:
  - `username`: 3-30 caracteres, sólo letras (a-zA-Z), números, guión bajo `_` y guion `-`.
  - `password`: 8-128 caracteres.

## Mejoras sugeridas (próximos pasos)

- Añadir validación del tipo y tamaño de archivo en Multer.
- Añadir paginación / búsqueda en la lista de archivos.
- Previsualizar imágenes/PDFs inline en el dashboard.
- Añadir tests automatizados para endpoints de usuario y archivos.
 
Además implementadas en el dashboard:

- Búsqueda por nombre de archivo y paginación (controles visibles en el dashboard).
- Previsualización inline para imágenes y PDF dentro de un modal, y enlaces de descarga para otros tipos.

## Contacto

Si quieres que automatice pruebas (login → upload → download → delete) o que añada recarga automática con `nodemon` + `browser-sync`, dímelo y lo preparo.

---
README generado automáticamente por el asistente para el proyecto local.
