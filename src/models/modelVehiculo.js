/* modelo para vehiculo */
const poolDB = require('../config_db/config_mysql');

/* Buscar persona activa */
const buscarPersonaPorId = async (idPersona) => {
    const sql = ` SELECT id_persona FROM PERSONAS WHERE id_persona = ? AND UPPER(estado) = 'ACTIVO' LIMIT 1`;

    const [rows] = await poolDB.query(sql, [idPersona]);

    return rows.length > 0 ? rows[0] : null;
};

// Buscar vehículo por placa
const buscarVehiculo = async (placa) => {
    const sql = `
        SELECT id_vehiculo
        FROM VEHICULOS
        WHERE placa = ?
        LIMIT 1
    `;

    const [rows] = await poolDB.query(sql, [placa]);

    return rows.length > 0 ? rows[0] : null;
};

/* Listar vehículos por persona */
const listarVehiculosPorPersona = async idPersona => {
    const sql = ` SELECT * FROM VEHICULOS WHERE id_persona = ? AND UPPER(estado) = 'ACTIVO' ORDER BY id_vehiculo DESC`;

    const [rows] = await poolDB.query(sql, [idPersona]);

    return rows;
};


// Registrar vehículo
const registrarVehiculo = async (vehiculo) => {
    const sql = `INSERT INTO VEHICULOS (
            id_persona,
            placa,
            marca,
            modelo,
            anio,
            color,
            vin,
            numero_motor,
            numero_chasis,
            observaciones,
            estado,
            fecha_modificacion )VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const [resultado] = await poolDB.query(sql, [
        vehiculo.id_persona,
        vehiculo.placa,
        vehiculo.marca,
        vehiculo.modelo,
        vehiculo.anio,
        vehiculo.color,
        vehiculo.vin,
        vehiculo.numero_motor,
        vehiculo.numero_chasis,
        vehiculo.observaciones,
        vehiculo.estado,
        vehiculo.fecha_modificacion
    ]);

    return resultado;
};

// Actualizar vehículo
const actualizarVehiculo = async (idVehiculo, datos) => {
    const sql = `
        UPDATE VEHICULOS
        SET
            placa = ?,
            marca = ?,
            modelo = ?,
            anio = ?,
            color = ?,
            vin = ?,
            numero_motor = ?,
            numero_chasis =?,
            observaciones =?,
            fecha_modificacion = ? 
        WHERE id_vehiculo = ?`;

    try {
        const [resultado] = await poolDB.query(sql, [
            datos.placa,
            datos.marca,
            datos.modelo,
            datos.anio,
            datos.color,
            datos.vin,
            datos.numero_motor,
            datos.numero_chasis,
            datos.observaciones,
            datos.fecha_modificacion,
            idVehiculo
        ]);

        return resultado;

    } catch (error) {
        throw error;
    }
};



/* Eliminar del listado conservando el historial */
const eliminarVehiculo = async (idVehiculo) => {
    const sql = `
        UPDATE VEHICULOS
        SET estado = 'INACTIVO'
        WHERE id_vehiculo = ?
          AND estado = 'ACTIVO'
    `;

    const [resultado] = await poolDB.query(sql, [idVehiculo]);

    return resultado;
};


module.exports = {
    buscarPersonaPorId,
    buscarVehiculo,
    listarVehiculosPorPersona,
    registrarVehiculo,
    actualizarVehiculo,
    eliminarVehiculo
};