const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const { isAuthenticated } = require('../middleware/auth');

// Aplicamos el middleware a todas las rutas de archivos
router.use(isAuthenticated);

// POST /api/files/upload
router.post('/upload', fileController.upload, fileController.handleUpload);

// GET /api/files
router.get('/', fileController.getUserFiles);

// GET /api/files/:id/download
router.get('/:id/download', fileController.downloadFile);

// DELETE /api/files/:id
router.delete('/:id', fileController.deleteFile);

// GET /api/files/:id/view
router.get('/:id/view', fileController.viewFile);

module.exports = router;
