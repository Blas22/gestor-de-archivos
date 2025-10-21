const db = require('../database.js');
const bcrypt = require('bcrypt');
const saltRounds = 10;

exports.register = (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ message: 'Usuario y contraseña son requeridos.' });
    }

    // Validación: username 3-30 chars, solo letras, números, guión y guión bajo
    const usernameRegex = /^[a-zA-Z0-9_-]{3,30}$/;
    if (!usernameRegex.test(username)) {
        return res.status(400).json({ message: 'El nombre de usuario debe tener entre 3 y 30 caracteres y solo puede contener letras, números, guiones y guion bajo.' });
    }

    // Validación: password 8-128 caracteres
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
        return res.status(400).json({ message: 'La contraseña debe tener entre 8 y 128 caracteres.' });
    }

    bcrypt.hash(password, saltRounds, (err, hash) => {
        if (err) return res.status(500).json({ message: 'Error al hashear la contraseña.' });

        const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
        db.run(sql, [username, hash], function(err) {
            if (err) {
                // SQLite returns a constraint error when unique fails
                if (err.message && err.message.includes('UNIQUE')) {
                    return res.status(409).json({ message: 'El nombre de usuario ya está en uso.' });
                }
                console.error('DB error creating user:', err);
                return res.status(500).json({ message: 'Error al crear el usuario.' });
            }
            res.status(201).json({ message: 'Usuario registrado con éxito!', userId: this.lastID });
        });
    });
};

exports.login = (req, res) => {
    const { username, password } = req.body;
    const sql = 'SELECT * FROM users WHERE username = ?';

    db.get(sql, [username], (err, user) => {
        if (err) return res.status(500).json({ message: 'Error del servidor.' });
        if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });

        bcrypt.compare(password, user.password, (err, result) => {
            if (result) {
                // Contraseña correcta: creamos la sesión
                req.session.user = { id: user.id, username: user.username };
                res.json({ message: 'Login exitoso!' });
            } else {
                res.status(401).json({ message: 'Contraseña incorrecta.' });
            }
        });
    });
};

exports.logout = (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ message: 'No se pudo cerrar la sesión.' });
        }
        res.redirect('/login.html');
    });
};

exports.checkAuth = (req, res) => {
    if (req.session.user) {
        res.json({ user: req.session.user });
    } else {
        res.status(401).json({ message: 'No autenticado.' });
    }
};