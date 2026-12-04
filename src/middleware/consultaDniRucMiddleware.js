const axios = require('axios');

const URL_BASE_DNIRUC = 'https://dniruc.apisperu.com/api/v1';
const TIEMPO_MAXIMO_CONSULTA = 10000;

// Validar el documento, consultar APIsPERU desde el servidor y devolver los datos normalizados.
const consultarDocumentoDniRuc = async (req, res) => {
    const tipoDocumento = String(req.params.tipoDocumento || '').trim().toUpperCase();
    const documento = String(req.params.documento || '').trim();
    const longitudEsperada = tipoDocumento === 'DNI' ? 8 : tipoDocumento === 'RUC' ? 11 : 0;

    if (!longitudEsperada) {
        return res.status(400).json({
            ok: false,
            mensaje: 'El tipo de documento debe ser DNI o RUC.'
        });
    }

    if (!new RegExp(`^\\d{${longitudEsperada}}$`).test(documento)) {
        return res.status(400).json({
            ok: false,
            mensaje: tipoDocumento === 'DNI'
                ? 'El DNI debe contener exactamente 8 dígitos.'
                : 'El RUC debe contener exactamente 11 dígitos.'
        });
    }

    const token = process.env.APISPERU_DNI_RUC_TOKEN;
    if (!token) {
        return res.status(500).json({
            ok: false,
            mensaje: 'No está configurado el token de consulta de DNI/RUC.'
        });
    }

    try {
        const respuesta = await axios.get(
            `${URL_BASE_DNIRUC}/${tipoDocumento.toLowerCase()}/${encodeURIComponent(documento)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/json'
                },
                timeout: TIEMPO_MAXIMO_CONSULTA
            }
        );

        const datosProveedor = respuesta.data?.data || respuesta.data || {};
        let datosNormalizados;

        if (tipoDocumento === 'DNI') {
            const nombres = String(datosProveedor.nombres || '').trim();
            const apellidos = [datosProveedor.apellidoPaterno, datosProveedor.apellidoMaterno]
                .map(apellido => String(apellido || '').trim())
                .filter(Boolean)
                .join(' ');

            if (String(datosProveedor.dni || '') !== documento || !nombres || !apellidos) {
                return res.status(404).json({
                    ok: false,
                    mensaje: 'No se encontraron datos completos para ese DNI.'
                });
            }

            datosNormalizados = {
                tipo_documento: 'DNI',
                documento,
                nombres,
                apellidos
            };
        } else {
            const razonSocial = String(datosProveedor.razonSocial || '').trim();

            if (String(datosProveedor.ruc || '') !== documento || !razonSocial) {
                return res.status(404).json({
                    ok: false,
                    mensaje: 'No se encontraron datos para ese RUC.'
                });
            }

            datosNormalizados = {
                tipo_documento: 'RUC',
                documento,
                razon_social: razonSocial,
                direccion: String(datosProveedor.direccion || '').trim(),
                estado: String(datosProveedor.estado || '').trim(),
                condicion: String(datosProveedor.condicion || '').trim()
            };
        }

        return res.status(200).json({
            ok: true,
            datos: datosNormalizados
        });
    } catch (error) {
        const estadoProveedor = error.response?.status;
        const estadoRespuesta = estadoProveedor === 401 || estadoProveedor === 403
            ? 502
            : estadoProveedor === 404
                ? 404
                : estadoProveedor === 429
                    ? 503
                    : 502;
        const mensaje = estadoProveedor === 401 || estadoProveedor === 403
            ? 'APIsPERU rechazó el token de consulta.'
            : estadoProveedor === 404
                ? `No se encontraron datos para ese ${tipoDocumento}.`
                : estadoProveedor === 429
                    ? 'APIsPERU alcanzó el límite de consultas. Inténtalo más tarde.'
                    : error.code === 'ECONNABORTED'
                        ? 'La consulta a APIsPERU excedió el tiempo de espera.'
                        : 'No se pudo completar la consulta con APIsPERU.';

        console.error('Error al consultar DNI/RUC en APIsPERU:', estadoProveedor || error.code || error.message);
        return res.status(estadoRespuesta).json({
            ok: false,
            mensaje
        });
    }
};

module.exports = {
    consultarDocumentoDniRuc
};