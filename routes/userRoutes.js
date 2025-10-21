const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// Rutas públicas
router.post('/register', userController.register);
router.post('/login', userController.login);

// Rutas que requieren sesión
router.get('/logout', userController.logout);
router.get('/check-auth', userController.checkAuth); // Para que el frontend sepa si hay sesión

module.exports = router;