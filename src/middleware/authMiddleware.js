const jwt = require('jsonwebtoken');
const modelAuth = require('../models/modelAuth');


/* ==================== PROTEGER API ==================== */

const verificarToken = async (req, res, next) => {
    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Debe iniciar sesión'
        });
    }

    let datosToken;

    // Comprobar el JWT.
    try {
        datosToken = jwt.verify(token, process.env.JWT_SECRET);

        if (!datosToken.usuario) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Sesión no válida'
            });
        }

    } catch (error) {
        return res.status(401).json({
            ok: false,
            mensaje: 'Sesión inválida o expirada'
        });
    }

    // Consultar usuario y rol actual mediante el modelo.
    try {
        const usuario = await modelAuth.buscarUsuarioAutorizado(
            datosToken.usuario
        );

        if (!usuario) {
            return res.status(401).json({
                ok: false,
                mensaje: 'El usuario o su rol no se encuentra activo'
            });
        }

        req.usuario = usuario;

        next();

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            ok: false,
            mensaje: 'Error al verificar la sesión'
        });
    }
};


/* ==================== PROTEGER VISTAS HBS ==================== */

const verificarVista = async (req, res, next) => {
    const token = req.cookies?.token;

    if (!token) {
        return res.redirect('/');
    }

    let datosToken;

    try {
        datosToken = jwt.verify(token, process.env.JWT_SECRET);

        if (!datosToken.usuario) {
            return res.redirect('/');
        }

    } catch (error) {
        return res.redirect('/');
    }

    try {
        const usuario = await modelAuth.buscarUsuarioAutorizado(
            datosToken.usuario
        );

        if (!usuario) {
            return res.redirect('/');
        }

        req.usuario = usuario;

        next();

    } catch (error) {
        console.error(error);

        return res.status(500).send('Error al verificar la sesión');
    }
};


/* ==================== ROLES PARA API ==================== */

const verificarRol = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Debe iniciar sesión'
            });
        }

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                ok: false,
                mensaje: 'No tiene permisos para realizar esta operación'
            });
        }

        next();
    };
};


/* ==================== ROLES PARA VISTAS ==================== */

const verificarRolVista = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.redirect('/');
        }

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).send(
                'ACCESO DENEGADO!!!'
            );
        }

        next();
    };
};


module.exports = {
    verificarToken,
    verificarVista,
    verificarRol,
    verificarRolVista
};