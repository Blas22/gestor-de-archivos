exports.isAuthenticated = (req, res, next) => {
    if (req.session.user) {
        return next(); // Si el usuario tiene sesión, continuamos
    }
    res.status(401).json({ message: 'Acceso no autorizado. Debes iniciar sesión.' });
};