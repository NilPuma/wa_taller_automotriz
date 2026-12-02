/* modelo para persona */
const poolDB = require('../config_db/config_mysql');

const listarPersonas = async () => {
    const db = `SELECT * FROM personas WHERE estado = 'activo' ORDER BY id_persona DESC`;
    try {
        const [rows] = await poolDB.query(db)
        return rows
    } catch (error) {
        throw error;
    }
};

const listarUsuarios = async () => {
    const db = "SELECT * FROM usuarios";
    try {
        const [rows] = await poolDB.query(db)
        return rows
    } catch (error) {
        throw error;
    }
};


// Buscar persona por ID
const buscarPersonaId = async (idPersona) => {

    const sql = `SELECT * FROM personas WHERE id_persona = ? LIMIT 1`;

    try { 
        const [rows] = await poolDB.query(sql, [idPersona]);
        return rows.length > 0 ? rows[0]: null;

    } catch (error) {

        throw error;
    }
};
const buscarDocumento = async (documento, idPersona) => {

    const sql = `SELECT id_persona FROM personas WHERE documento = ? AND id_persona <> ? LIMIT 1`;

    try {

        const [rows] = await poolDB.query(
            sql,
            [
                documento,
                idPersona
            ]
        );
        return rows.length > 0 ? rows[0]: null;
    } catch (error) {

        throw error;
    }

};

const actualizarPersona = async (idPersona, datos) => {
    const sql = `UPDATE personas SET documento = ?, nombres = ?, apellidos = ?, telefono = ?, fecha_modificacion = CURDATE() WHERE id_persona = ?`;

    try {
        const [result] = await poolDB.query(
            sql,
            [
                datos.documento,
                datos.nombres,
                datos.apellidos,
                datos.telefono,
                idPersona
            ]
        );
        return result;
    } catch (error) {

        throw error;
    }

};

const buscarPersona = async (persona) => {

    const sql = `SELECT * FROM personas WHERE documento = ? LIMIT 1`;

    try {
        const [rows] = await poolDB.query(sql, [persona]);
        return rows.length > 0 ? rows[0] : null;
        
    } catch (error) {
        throw error;
    }
};
const buscarUsuario = async (usuario) => {

    const sql = `SELECT * FROM usuarios WHERE usuario = ? LIMIT 1`;

    try {
        const [rows] = await poolDB.query(sql, [usuario]);
        return rows.length > 0 ? rows[0] : null;
        
    } catch (error) {
        throw error;
    }
};

const registrarPersona = async (datosPersona, datosUsuario) => {
    const conexion = await poolDB.getConnection();
    try {
        // Iniciamos la transacción
        await conexion.beginTransaction();

        const sqlPersona = `INSERT INTO personas (tipo_persona, tipo_documento, documento, nombres, apellidos, direccion, telefono, correo, estado, fecha_modificacion)VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        
        const [resPersona] = await conexion.query(sqlPersona,
            [
                datosPersona.tipo_persona,
                datosPersona.tipo_documento,
                datosPersona.documento,
                datosPersona.nombres,
                datosPersona.apellidos,
                datosPersona.direccion,
                datosPersona.telefono,
                datosPersona.correo,
                datosPersona.estado,
                datosPersona.fecha
            ]
        );
        //Obtener id de la persona
        const id_persona = resPersona.insertId;

        //Insertar Usuario
        const sqlUsuario = `INSERT INTO usuarios(id_persona, id_rol, usuario, password, estado, fecha_modificacion)VALUES (?, ?, ?, ?, ?, ?)`;

        const [resUsuario] = await conexion.query(sqlUsuario,
            [
                id_persona,
                datosUsuario.rol,
                datosUsuario.correo,
                datosUsuario.passwordHash,
                datosUsuario.estado,
                datosUsuario.fecha
            ]
        );
        //Confirmar la transaccion
        await conexion.commit();
        return {
            id_persona: id_persona,
            id_usuario: resUsuario.insertId
        };
    } catch (error) {
        // Si algo falla, deshacemos todo
        await conexion.rollback();
        throw error;
    } finally {
        // Liberamos la conexión
        conexion.release();
    }

};

const eliminarPersona = async (idPersona) => {

    const sql = `UPDATE personas SET estado = 'inactivo', fecha_modificacion = CURDATE() WHERE id_persona = ?`;

    try {

        const [result] = await poolDB.query( sql, [idPersona]);


        return result;


    } catch (error) {

        throw error;

    }

};

// ======================================================
// OPERACIONES ADICIONALES DE MECÁNICO
// ======================================================
// ======================================================
// LISTAR personas (con filtro opcional de búsqueda)
// ======================================================
const listarPersonasMecanico = async (busqueda = null) => {
    let sql = `
        SELECT
            id_persona,
            tipo_persona,
            tipo_documento,
            documento,
            nombres,
            apellidos,
            correo,
            direccion,
            telefono,
            estado,
            fecha_modificacion
        FROM personas
    `;
    const params = [];

    if (busqueda) {
        sql += ` WHERE (
            nombres LIKE ? OR
            apellidos LIKE ? OR
            documento LIKE ? OR
            correo LIKE ?
        )`;
        const q = `%${busqueda}%`;
        params.push(q, q, q, q);
    }

    sql += ` ORDER BY id_persona DESC`;

    try {
        const [rows] = await poolDB.query(sql, params);
        return rows;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// LISTAR personas POR ROL (útil para filtrar clientes/mecánicos)
// ======================================================
const listarPersonasPorRol = async (idRol) => {
    const sql = `
        SELECT
            p.id_persona,
            p.tipo_persona,
            p.tipo_documento,
            p.documento,
            p.nombres,
            p.apellidos,
            p.correo,
            p.direccion,
            p.telefono,
            p.estado
        FROM personas p
        INNER JOIN usuarios u ON u.id_persona = p.id_persona
        WHERE u.id_rol = ?
        ORDER BY p.id_persona DESC
    `;

    try {
        const [rows] = await poolDB.query(sql, [idRol]);
        return rows;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// BUSCAR PERSONA POR ID
// ======================================================
const buscarPersonaPorId = async (idPersona) => {
    const sql = `SELECT * FROM personas WHERE id_persona = ? LIMIT 1`;

    try {
        const [rows] = await poolDB.query(sql, [idPersona]);
        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// BUSCAR PERSONA POR DOCUMENTO (DNI/RUC)
// ======================================================
const buscarPersonaPorDocumento = async (tipoDocumento, documento) => {
    const sql = `
        SELECT * FROM personas
        WHERE tipo_documento = ? AND documento = ?
        LIMIT 1
    `;

    try {
        const [rows] = await poolDB.query(sql, [tipoDocumento, documento]);
        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// REGISTRAR PERSONA
// ======================================================
const registrarPersonaSinUsuario = async (datos) => {
    const sql = `
        INSERT INTO personas
        (tipo_persona, tipo_documento, documento, nombres, apellidos,
         correo, direccion, telefono, estado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
        const [result] = await poolDB.query(sql, [
            datos.tipo_persona || 'NATURAL',
            datos.tipo_documento,
            datos.documento,
            datos.nombres,
            datos.apellidos || null,
            datos.correo || null,
            datos.direccion || null,
            datos.telefono || null,
            datos.estado || 'ACTIVO'
        ]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// ACTUALIZAR PERSONA
// ======================================================
const actualizarPersonaCompleta = async (idPersona, datos) => {
    const sql = `
        UPDATE personas SET
            tipo_persona   = ?,
            tipo_documento = ?,
            documento      = ?,
            nombres        = ?,
            apellidos      = ?,
            correo         = ?,
            direccion      = ?,
            telefono       = ?,
            estado         = ?,
            fecha_modificacion = CURDATE()
        WHERE id_persona = ?
    `;

    try {
        const [result] = await poolDB.query(sql, [
            datos.tipo_persona,
            datos.tipo_documento,
            datos.documento,
            datos.nombres,
            datos.apellidos || null,
            datos.correo || null,
            datos.direccion || null,
            datos.telefono || null,
            datos.estado || 'ACTIVO',
            idPersona
        ]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// CAMBIAR ESTADO (soft delete / reactivar)
// ======================================================
const cambiarEstadoPersona = async (idPersona, estado) => {
    const sql = `
        UPDATE personas SET
            estado = ?,
            fecha_modificacion = CURDATE()
        WHERE id_persona = ?
    `;

    try {
        const [result] = await poolDB.query(sql, [estado, idPersona]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// ELIMINAR PERSONA (físico — usar con cuidado por FKs)
// ======================================================
const eliminarPersonaFisica = async (idPersona) => {
    const sql = `DELETE FROM personas WHERE id_persona = ?`;

    try {
        const [result] = await poolDB.query(sql, [idPersona]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// EXPORTS
// ======================================================

// ======================================================
// LISTAR usuarios (con búsqueda opcional por usuario/nombre/documento)
// ======================================================
const listarUsuariosMecanico = async (busqueda = null) => {
    let sql = `
        SELECT
            u.id_usuario,
            u.id_persona,
            u.id_rol,
            u.usuario,
            u.foto_url,
            u.estado,
            u.ultimo_acceso,
            u.fecha_modificacion,
            p.tipo_documento,
            p.documento,
            p.nombres,
            p.apellidos,
            p.correo,
            p.telefono,
            r.nombre AS rol_nombre
        FROM usuarios u
        INNER JOIN personas p ON p.id_persona = u.id_persona
        INNER JOIN roles r    ON r.id_rol     = u.id_rol
    `;
    const params = [];

    if (busqueda) {
        sql += ` WHERE (
            u.usuario LIKE ? OR
            p.nombres LIKE ? OR
            p.apellidos LIKE ? OR
            p.documento LIKE ? OR
            p.correo LIKE ?
        )`;
        const q = `%${busqueda}%`;
        params.push(q, q, q, q, q);
    }

    sql += ` ORDER BY u.id_usuario DESC`;

    try {
        const [rows] = await poolDB.query(sql, params);
        return rows;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// LISTAR usuarios POR ROL
// ======================================================
const listarUsuariosPorRol = async (idRol) => {
    const sql = `
        SELECT
            u.id_usuario,
            u.id_persona,
            u.id_rol,
            u.usuario,
            u.foto_url,
            u.estado,
            u.ultimo_acceso,
            p.nombres,
            p.apellidos,
            p.documento,
            p.correo
        FROM usuarios u
        INNER JOIN personas p ON p.id_persona = u.id_persona
        WHERE u.id_rol = ?
        ORDER BY u.id_usuario DESC
    `;

    try {
        const [rows] = await poolDB.query(sql, [idRol]);
        return rows;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// BUSCAR USUARIO POR ID
// ======================================================
const buscarUsuarioPorId = async (idUsuario) => {
    const sql = `
        SELECT
            u.id_usuario,
            u.id_persona,
            u.id_rol,
            u.usuario,
            u.foto_url,
            u.estado,
            u.ultimo_acceso,
            u.fecha_modificacion,
            p.tipo_persona,
            p.tipo_documento,
            p.documento,
            p.nombres,
            p.apellidos,
            p.correo,
            p.direccion,
            p.telefono,
            r.nombre AS rol_nombre
        FROM usuarios u
        INNER JOIN personas p ON p.id_persona = u.id_persona
        INNER JOIN roles r    ON r.id_rol     = u.id_rol
        WHERE u.id_usuario = ?
        LIMIT 1
    `;

    try {
        const [rows] = await poolDB.query(sql, [idUsuario]);
        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// BUSCAR USUARIO POR NOMBRE DE USUARIO (sin password)
// ======================================================
const buscarUsuarioPorNombre = async (usuario) => {
    const sql = `
        SELECT
            u.id_usuario,
            u.id_persona,
            u.id_rol,
            u.usuario,
            u.foto_url,
            u.estado,
            u.ultimo_acceso,
            p.nombres,
            p.apellidos,
            p.documento,
            p.correo,
            r.nombre AS rol_nombre
        FROM usuarios u
        INNER JOIN personas p ON p.id_persona = u.id_persona
        INNER JOIN roles r    ON r.id_rol     = u.id_rol
        WHERE u.usuario = ?
        LIMIT 1
    `;

    try {
        const [rows] = await poolDB.query(sql, [usuario]);
        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// BUSCAR USUARIO POR PERSONA (1 persona = 1 usuario)
// ======================================================
const buscarUsuarioPorPersona = async (idPersona) => {
    const sql = `SELECT * FROM usuarios WHERE id_persona = ? LIMIT 1`;

    try {
        const [rows] = await poolDB.query(sql, [idPersona]);
        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// REGISTRAR USUARIO (el password ya viene hasheado desde modelAuth)
// ======================================================
const registrarUsuario = async (datos) => {
    const sql = `
        INSERT INTO usuarios
        (id_persona, id_rol, usuario, password, foto_url, estado, ultimo_acceso)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    try {
        const [result] = await poolDB.query(sql, [
            datos.id_persona,
            datos.id_rol,
            datos.usuario,
            datos.password,
            datos.foto_url || null,
            datos.estado || 'ACTIVO',
            datos.ultimo_acceso || null
        ]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// ACTUALIZAR USUARIO (sin tocar password)
// ======================================================
const actualizarUsuario = async (idUsuario, datos) => {
    const sql = `
        UPDATE usuarios SET
            id_rol      = ?,
            usuario     = ?,
            foto_url    = ?,
            estado      = ?,
            fecha_modificacion = CURDATE()
        WHERE id_usuario = ?
    `;

    try {
        const [result] = await poolDB.query(sql, [
            datos.id_rol,
            datos.usuario,
            datos.foto_url || null,
            datos.estado || 'ACTIVO',
            idUsuario
        ]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// CAMBIAR ESTADO (soft delete / reactivar)
// ======================================================
const cambiarEstadoUsuario = async (idUsuario, estado) => {
    const sql = `
        UPDATE usuarios SET
            estado = ?,
            fecha_modificacion = CURDATE()
        WHERE id_usuario = ?
    `;

    try {
        const [result] = await poolDB.query(sql, [estado, idUsuario]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// ELIMINAR USUARIO (físico)
// ======================================================
const eliminarUsuario = async (idUsuario) => {
    const sql = `DELETE FROM usuarios WHERE id_usuario = ?`;

    try {
        const [result] = await poolDB.query(sql, [idUsuario]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// roles
// ======================================================
const listarRoles = async () => {
    const sql = `
        SELECT id_rol, nombre, descripcion, estado, fecha_modificacion
        FROM roles
        WHERE estado = 'ACTIVO'
        ORDER BY id_rol ASC
    `;

    try {
        const [rows] = await poolDB.query(sql);
        return rows;
    } catch (error) {
        throw error;
    }
};

const buscarRolPorId = async (idRol) => {
    const sql = `SELECT * FROM roles WHERE id_rol = ? LIMIT 1`;

    try {
        const [rows] = await poolDB.query(sql, [idRol]);
        return rows.length > 0 ? rows[0] : null;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// sucursales DEL USUARIO (usuarios_sucursales)
// ======================================================
const listarSucursalesDeUsuario = async (idUsuario) => {
    const sql = `
        SELECT
            s.id_sucursal,
            s.nombre,
            s.direccion,
            s.telefono,
            s.ruc,
            s.igv,
            s.hora_apertura,
            s.hora_cierre,
            us.id_usuario_sucursal
        FROM usuarios_sucursales us
        INNER JOIN sucursales s ON s.id_sucursal = us.id_sucursal
        WHERE us.id_usuario = ?
        ORDER BY s.id_sucursal ASC
    `;

    try {
        const [rows] = await poolDB.query(sql, [idUsuario]);
        return rows;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// ASIGNAR sucursales A UN USUARIO (reemplaza las existentes)
// ======================================================
const asignarSucursalesAUsuario = async (idUsuario, idSucursales) => {
    const conn = await poolDB.getConnection();

    try {
        await conn.beginTransaction();

        await conn.query(
            `DELETE FROM usuarios_sucursales WHERE id_usuario = ?`,
            [idUsuario]
        );

        if (Array.isArray(idSucursales) && idSucursales.length > 0) {
            const values = idSucursales.map(idSucursal => [idUsuario, idSucursal]);
            await conn.query(
                `INSERT INTO usuarios_sucursales (id_usuario, id_sucursal) VALUES ?`,
                [values]
            );
        }

        await conn.commit();
        return { ok: true, total: idSucursales.length };
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

// ======================================================
// QUITAR UNA SUCURSAL A UN USUARIO
// ======================================================
const quitarSucursalAUsuario = async (idUsuario, idSucursal) => {
    const sql = `
        DELETE FROM usuarios_sucursales
        WHERE id_usuario = ? AND id_sucursal = ?
    `;

    try {
        const [result] = await poolDB.query(sql, [idUsuario, idSucursal]);
        return result;
    } catch (error) {
        throw error;
    }
};

// ======================================================
// EXPORTS
// ======================================================

module.exports = {
    // Funciones originales de Administrador
    listarPersonas,
    listarUsuarios,
    buscarPersonaId,
    buscarDocumento,
    actualizarPersona,
    buscarPersona,
    buscarUsuario,
    registrarPersona,
    eliminarPersona,

    // Operaciones adicionales de personas para Mecánico
    listarPersonasMecanico,
    listarPersonasPorRol,
    buscarPersonaPorId,
    buscarPersonaPorDocumento,
    registrarPersonaSinUsuario,
    actualizarPersonaCompleta,
    cambiarEstadoPersona,
    eliminarPersonaFisica,

    // Operaciones adicionales de usuarios, roles y sucursales
    listarUsuariosMecanico,
    listarUsuariosPorRol,
    buscarUsuarioPorId,
    buscarUsuarioPorNombre,
    buscarUsuarioPorPersona,
    registrarUsuario,
    actualizarUsuario,
    cambiarEstadoUsuario,
    eliminarUsuario,
    listarRoles,
    buscarRolPorId,
    listarSucursalesDeUsuario,
    asignarSucursalesAUsuario,
    quitarSucursalAUsuario
};
