/* Controlador para vehiculo */
const model = require('../models/modelVehiculo');
const axios = require('axios');

/* Listar vehículos por persona */
const listarVehiculosPorPersona = async (req, res) => {
    try {
        const vehiculos = await model.listarVehiculosPorPersona(req.params.idPersona);

        return res.json({
            ok: true,
            vehiculos
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            ok: false,
            mensaje: 'Error al listar vehículos'
        });
    }
};

/* Consultar datos del vehículo por placa */
const consultarPlaca = async (req, res) => {
    try {
        const { placa } = req.body;

        if (typeof placa !== 'string' || !placa.trim()) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Por favor ingrese la placa'
            });
        }

        const placaConsulta = placa.trim().toUpperCase().replace(/[\s-]/g, '');

        if (!/^[A-Z0-9]{1,20}$/.test(placaConsulta)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'La placa no es válida'
            });
        }

        if (!process.env.API_EXTERNAL_PLACA) {
            return res.status(500).json({
                ok: false,
                mensaje: 'Falta configurar el token de consulta'
            });
        }

        // Consultar API externa
        const respuesta = await axios.post(
            'https://api.json.pe/api/placa',{placa: placaConsulta},
            {
                headers: {
                    Authorization: `Bearer ${process.env.API_EXTERNAL_PLACA}`,
                    'Content-Type': 'application/json'
                },
                timeout: 5000
            }
        );

        if (!respuesta.data.success || !respuesta.data.data) {
            return res.status(404).json({
                ok: false,
                mensaje: 'No se encontraron datos para la placa'
            });
        }

        const datos = respuesta.data.data;
        
        // Preparar datos con los nombres de nuestro proyecto
        const vehiculo = {
            placa: datos.placa || placaConsulta,
            marca: datos.marca || '',
            modelo: datos.modelo || '',
            anio: datos.anio || '',
            color: datos.color || '',
            vin: datos.vin || '',
            numero_motor: datos.motor || '',
            numero_chasis: datos.serie || ''
        };

        return res.json({ok: true,vehiculo});

    } catch (error) {
        console.error('Error al consultar placa:', error.response?.status || error.code);

        return res.status(502).json({
            ok: false,
            mensaje: 'No se pudo consultar la placa. Revise el servicio, token y créditos disponibles'
        });
    }
};

/* Registrar vehículo */
const registrarVehiculo = async (req, res) => {
    try {
        /* const { idPersona } = req.body; */
        const { idPersona, placa, marca, modelo, anio, color, vin, numeroMotor, numeroChasis, observaciones} = req.body;

        // Validar datos obligatorios
        if (!idPersona || !placa) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Seleccione un cliente e ingrese la placa'
            });
        }

        // Normalizar la placa antes de buscar y guardar
        const placaNormalizada = placa.trim().toUpperCase();

        // Verificar si el vehículo ya existe
        const vehiculoExiste = await model.buscarVehiculo(placaNormalizada);

        if (vehiculoExiste) {
            return res.status(409).json({
                ok: false,
                mensaje: 'La placa ya está registrada, incluso si está inactiva'
            });
        }

        // Verificar que el cliente exista y esté activo
        const personaExiste = await model.buscarPersonaPorId(idPersona);

        if (!personaExiste) {
            return res.status(404).json({
                ok: false,
                mensaje: 'El cliente no existe o está inactivo'
            });
        }

        // Preparar objeto
        const vehiculo = {
            id_persona: idPersona,
            placa: placaNormalizada,
            marca: marca,
            modelo: modelo,
            anio: anio,
            color: color,
            vin: vin.trim().toUpperCase(),
            numero_motor: numeroMotor.trim().toUpperCase(),
            numero_chasis: numeroChasis.trim().toUpperCase(),
            observaciones: observaciones,
            estado: 'ACTIVO',
            fecha_modificacion: new Date()
        };

        const resultado = await model.registrarVehiculo(vehiculo);

        return res.status(201).json({
            ok: true,
            mensaje: 'Vehículo registrado correctamente',
            id_vehiculo: resultado.insertId
        });

    } catch (error) {
        console.error(error);

        // También cubrir registros simultáneos con la misma placa
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                ok: false,
                mensaje: 'La placa ya está registrada'
            });
        }

        return res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar el vehículo, lado servidor '
        });
    }
};

/* Actualizar vehículo */
const actualizarVehiculo = async (req, res) => {
    
    try {
        const { idVehiculo } = req.params;
        const {placa, marca, modelo, anio, color, vin, numeroMotor, numeroChasis, observaciones} = req.body;
        // Validar datos obligatorios
        if (!placa || !idVehiculo) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Id de vehiculos y placa son obligatorios'
            });
        }
        const placaNormalizada = placa.trim().toUpperCase();

        // Verificar si el vehículo ya existe
        const vehiculoExiste = await model.buscarVehiculo(placaNormalizada);

        if (!vehiculoExiste) {
            return res.status(409).json({
                ok: false,
                mensaje: 'El vehiculo no existe...'
            });
        }
        // Rechazar solamente si pertenece a OTRO vehículo
        if (vehiculoExiste && Number(vehiculoExiste.id_vehiculo) !== Number(idVehiculo)
        ) {
            return res.status(409).json({
                ok: false,
                mensaje: 'La placa ya pertenece a otro vehículo'
            });
        }

        // Preparar objeto
        const vehiculo = {
            placa: placaNormalizada,
            marca: marca,
            modelo: modelo,
            anio: anio,
            color: color,
            vin: vin.trim().toUpperCase(),
            numero_motor: numeroMotor.trim().toUpperCase(),
            numero_chasis: numeroChasis.trim().toUpperCase(),
            observaciones: observaciones,
            fecha_modificacion: new Date()
        };
        const resultado = await model.actualizarVehiculo(idVehiculo, vehiculo);

        if (!resultado.affectedRows) {
            return res.status(404).json({
                ok: false,
                mensaje: 'El vehículo o cliente ya no está disponible'
            });
        }

        return res.status(201).json({
            ok: true,
            mensaje: 'Vehículo actualizado correctamente'
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                ok: false,
                mensaje: 'La placa ya está registrada, incluso si está inactiva'
            });
        }

        return res.status(500).json({
            ok: false,
            mensaje: 'Error al actualizar vehículo'
        });
    }
};


/* Eliminar vehículo del listado */
const eliminarVehiculo = async (req, res) => { 
    try {
        const{idVehiculo} = req.params;
        const resultado = await model.eliminarVehiculo(idVehiculo);
        
        if (!resultado.affectedRows) {
            return res.status(404).json({
                ok: false,
                mensaje: 'El vehículo ya no está disponible o no existe'
            });
        }

        return res.status(201).json({
            ok: true,
            mensaje: 'Vehículo eliminado correctamente'
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            ok: false,
            mensaje: 'Error al eliminar vehículo'
        });
    }
};


module.exports = {
    listarVehiculosPorPersona,
    registrarVehiculo,
    actualizarVehiculo,
    eliminarVehiculo,
    consultarPlaca
};