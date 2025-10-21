const db = require('../database.js');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Asegurar que la carpeta uploads exista (ruta absoluta)
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    try {
        fs.mkdirSync(uploadsDir, { recursive: true });
        console.log('Created uploads directory at', uploadsDir);
    } catch (err) {
        console.error('Could not create uploads directory', err);
    }
}

// Configuración de Multer para guardar archivos (ruta absoluta)
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        // Nombre único: timestamp + nombre original
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

exports.upload = multer({ storage: storage }).single('file'); // 'file' es el name del input en el form

exports.handleUpload = (req, res) => {
    // Verificar sesión
    if (!req.session || !req.session.user) {
        return res.status(401).json({ message: 'No autenticado. Inicia sesión para subir archivos.' });
    }

    // Multer añade req.file; comprobar
    if (!req.file) {
        return res.status(400).json({ message: 'No se subió ningún archivo.' });
    }

    const { originalname, filename } = req.file;
    const userId = req.session.user.id;

    const sql = 'INSERT INTO files (user_id, original_name, stored_name) VALUES (?, ?, ?)';
    db.run(sql, [userId, originalname, filename], function (err) {
        if (err) {
            console.error('DB error saving file record:', err);
            return res.status(500).json({ message: 'Error al guardar en la base de datos.' });
        }
        res.status(201).json({ message: 'Archivo subido con éxito!', fileId: this.lastID });
    });
};

exports.getUserFiles = (req, res) => {
    if (!req.session || !req.session.user) {
        return res.status(401).json({ message: 'No autenticado.' });
    }
    const userId = req.session.user.id;
    const q = req.query.q ? `%${req.query.q}%` : '%';
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = Math.max(1, parseInt(req.query.perPage) || 10);
    const offset = (page - 1) * perPage;

    const countSql = 'SELECT COUNT(*) AS count FROM files WHERE user_id = ? AND original_name LIKE ?';
    db.get(countSql, [userId, q], (err, row) => {
        if (err) {
            console.error('DB error counting files:', err);
            return res.status(500).json({ message: 'Error al consultar los archivos.' });
        }
        const total = row ? row.count : 0;
        const sql = 'SELECT id, original_name, stored_name, upload_date FROM files WHERE user_id = ? AND original_name LIKE ? ORDER BY upload_date DESC LIMIT ? OFFSET ?';
        db.all(sql, [userId, q, perPage, offset], (err2, rows) => {
            if (err2) {
                console.error('DB error fetching files:', err2);
                return res.status(500).json({ message: 'Error al consultar los archivos.' });
            }
            res.json({ files: rows, total, page, perPage, totalPages: Math.ceil(total / perPage) });
        });
    });
};

// Ver archivo en línea (inline preview) - solo propietario
exports.viewFile = (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ message: 'No autenticado.' });
    const fileId = req.params.id;
    const sql = 'SELECT * FROM files WHERE id = ?';
    db.get(sql, [fileId], (err, row) => {
        if (err) {
            console.error('DB error fetching file for view:', err);
            return res.status(500).json({ message: 'Error del servidor.' });
        }
        if (!row) return res.status(404).json({ message: 'Archivo no encontrado.' });
        if (row.user_id !== req.session.user.id) return res.status(403).json({ message: 'No autorizado.' });

        const filePath = path.join(uploadsDir, row.stored_name);
        // Send file without forcing download so browser can preview inline
        res.sendFile(filePath, (errSend) => {
            if (errSend) {
                console.error('Error sending file for view:', errSend);
                if (!res.headersSent) res.status(500).json({ message: 'Error al enviar el archivo.' });
            }
        });
    });
};

// Descargar un archivo (solo propietario)
exports.downloadFile = (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ message: 'No autenticado.' });
    const fileId = req.params.id;
    const sql = 'SELECT * FROM files WHERE id = ?';
    db.get(sql, [fileId], (err, row) => {
        if (err) {
            console.error('DB error fetching file for download:', err);
            return res.status(500).json({ message: 'Error del servidor.' });
        }
        if (!row) return res.status(404).json({ message: 'Archivo no encontrado.' });
        if (row.user_id !== req.session.user.id) return res.status(403).json({ message: 'No autorizado.' });

        const filePath = path.join(uploadsDir, row.stored_name);
        res.download(filePath, row.original_name, (err) => {
            if (err) {
                console.error('Error sending file:', err);
                if (!res.headersSent) res.status(500).json({ message: 'Error al descargar el archivo.' });
            }
        });
    });
};

// Borrar un archivo (solo propietario)
exports.deleteFile = (req, res) => {
    if (!req.session || !req.session.user) return res.status(401).json({ message: 'No autenticado.' });
    const fileId = req.params.id;
    const sql = 'SELECT * FROM files WHERE id = ?';
    db.get(sql, [fileId], (err, row) => {
        if (err) {
            console.error('DB error fetching file for delete:', err);
            return res.status(500).json({ message: 'Error del servidor.' });
        }
        if (!row) return res.status(404).json({ message: 'Archivo no encontrado.' });
        if (row.user_id !== req.session.user.id) return res.status(403).json({ message: 'No autorizado.' });

        const filePath = path.join(uploadsDir, row.stored_name);
        fs.unlink(filePath, (err) => {
            if (err) console.error('Error removing file from disk:', err);
            // Borrar registro en BD independientemente del resultado del unlink (no fatal)
            db.run('DELETE FROM files WHERE id = ?', [fileId], function (err2) {
                if (err2) {
                    console.error('DB error deleting file record:', err2);
                    return res.status(500).json({ message: 'Error al borrar el registro.' });
                }
                res.json({ message: 'Archivo eliminado.' });
            });
        });
    });
};