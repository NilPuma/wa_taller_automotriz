const axios = require('axios');

const URL_API_PLACA = process.env.JSON_PE_API_URL || 'https://api.json.pe/api/placa';
const TIEMPO_MAXIMO_CONSULTA = 10000;

// Validar la placa, consultar JSON.pe y devolver los datos vehiculares al cliente.
const consultarVehiculoExterno = async (req, res) => {
    const placa = String(req.params.placa || '')
        .trim()
        .toUpperCase()
        .replace(/[\s-]/g, '');

    if (!/^[A-Z0-9]{6}$/.test(placa)) {
        return res.status(400).json({
            ok: false,
            mensaje: 'La placa debe contener exactamente 6 letras o números.'
        });
    }

    const apiKey = process.env.JSON_PE_API_KEY;
    if (!apiKey) {
        return res.status(500).json({
            ok: false,
            mensaje: 'No está configurada la clave de consulta vehicular.'
        });
    }

    try {
        const respuesta = await axios.post(
            URL_API_PLACA,
            { placa },
            {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                },
                timeout: TIEMPO_MAXIMO_CONSULTA
            }
        );

        const cuerpo = respuesta.data || {};
        const datosProveedor = cuerpo.data;

        if (cuerpo.success !== true || !datosProveedor) {
            return res.status(404).json({
                ok: false,
                mensaje: cuerpo.message || 'No se encontraron datos para esa placa.'
            });
        }

        const datos = {
            placa: String(datosProveedor.placa || placa).trim().toUpperCase(),
            marca: String(datosProveedor.marca || '').trim(),
            modelo: String(datosProveedor.modelo || '').trim(),
            serie: String(datosProveedor.serie || '').trim(),
            color: String(datosProveedor.color || '').trim(),
            motor: String(datosProveedor.motor || '').trim(),
            vin: String(datosProveedor.vin || '').trim(),
            anio: datosProveedor.anio ? String(datosProveedor.anio).trim() : ''
        };

        return res.status(200).json({
            ok: true,
            datos
        });
    } catch (error) {
        const estadoProveedor = error.response?.status;
        const estadoRespuesta = estadoProveedor === 404
            ? 404
            : estadoProveedor === 400
                ? 400
            : estadoProveedor === 429
                ? 503
                : 502;
        const mensaje = estadoProveedor === 401 || estadoProveedor === 403
            ? 'JSON.pe rechazó la clave de consulta vehicular.'
            : estadoProveedor === 404
                ? 'No se encontraron datos para esa placa.'
                : estadoProveedor === 400
                    ? error.response?.data?.message || 'JSON.pe rechazó el formato de la placa.'
                : estadoProveedor === 429
                    ? 'Se alcanzó el límite de consultas. Inténtelo más tarde.'
                    : error.code === 'ECONNABORTED'
                        ? 'La consulta vehicular excedió el tiempo de espera.'
                        : 'No se pudo completar la consulta vehicular.';

        console.error('Error al consultar vehículo por placa:', estadoProveedor || error.code || error.message);
        return res.status(estadoRespuesta).json({
            ok: false,
            mensaje
        });
    }
};

module.exports = {
    consultarVehiculoExterno
};
