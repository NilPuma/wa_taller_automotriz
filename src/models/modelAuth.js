const poolDB = require('../config_db/config_mysql');

/* const listarUsuarios = async () => {
    const db = "SELECT * FROM usuarios";
    try {
        const [rows] = await poolDB.query(db)
        return rows
    } catch (error) {
        throw error;
    }
}; */
const buscarUsuario = async (usuario) => {

    const sql = `SELECT * FROM usuarios WHERE usuario = ? LIMIT 1`;

    try {
        const [rows] = await poolDB.query(sql, [usuario]);
        return rows.length > 0 ? rows[0] : null;

    } catch (error) {
        throw error;
    }
};
/* Obtener usuario activo con su rol actual */
const buscarUsuarioAutorizado = async (usuario) => {
    const sql = `
        SELECT
            u.id_usuario,
            u.id_persona,
            u.usuario,
            u.id_rol,
            UPPER(r.nombre) AS rol
        FROM USUARIOS u
        INNER JOIN ROLES r ON r.id_rol = u.id_rol
        WHERE u.usuario = ?
          AND UPPER(u.estado) = 'ACTIVO'
          AND UPPER(r.estado) = 'ACTIVO'
        LIMIT 1
    `;

    const [rows] = await poolDB.query(sql, [usuario]);

    return rows.length > 0 ? rows[0] : null;
};

module.exports = {
    buscarUsuario,
    buscarUsuarioAutorizado
}