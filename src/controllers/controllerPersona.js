const bcrypt = require('bcryptjs');
const model = require('../models/modelPersona');
const axios = require('axios');

const URL_BASE_DNIRUC = 'https://dniruc.apisperu.com/api/v1';
const TIEMPO_MAXIMO_CONSULTA_DNIRUC = 10000;

/* Controlador para persona */

/* const app = require('../../app.js');
const server = app.listen(app.get('port')); */
//Websockets
/* const socketIO = require('socket.io');
const io = socketIO(server); */

/* io.of('/index').on('connection', async(socket)=>{
    try {
        const usuarios = await model.listarUsuarios();
        io.of('/index').to(socket.id).emit('/index/listarUsuarios', usuarios);
    } catch (error) {
        console.log(error);
        return res.status(500).send("Internal Server Error")
    }
    
}); */

// RUTA PARA LA API (JSON)
const listarPersonas = async (req, res) => {
  try {
    const personas = await model.listarPersonas();
    res.json(personas); //Empaquetamos en formato json para enviar a router
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
const listarUsuarios = async (req, res) => {
  try {
    const usuarios = await model.listarUsuarios();
    res.json(usuarios);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/* Registrar Persona */
const registrarPersona = async (req, res) => {
  try {
    const {tipo_persona, tipo_documento,documento, nombres, apellidos, direccion, telefono, correo, password } = req.body;

    //Validar datos
    if (!tipo_persona || !tipo_documento || !documento || !nombres || !telefono || !correo || !password ) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Todos los campos son obligatorios...'
      });
    }
    //Verificar si el usuario ya existe
    const personaExiste = await model.buscarPersona(documento);
    const usuarioExiste = await model.buscarUsuario(correo);
    if (personaExiste) {
      return res.status(409).json({
        ok: false,
        mensaje: 'La persona ya se encuentra registrado...'
      });
    }
    if (usuarioExiste) {
      return res.status(409).json({
        ok: false,
        mensaje: 'El correo ya se esta usando, ingrese uno diferente...'
      });
    }
    //Encriptar contraseña
    const passwordHash = await bcrypt.hash(password, 10);
    let persona ={
      tipo_persona,
      tipo_documento,
      documento, 
      nombres, 
      apellidos,
      direccion, 
      telefono, 
      correo,
      estado: 'activo',
      fecha : new Date(),
    }
    let usuario = {
      rol : 4,
      correo,
      passwordHash,
      estado : 'activo',
      fecha: new Date()
    }

    //Guardar persona
    await model.registrarPersona(persona, usuario);

    // Respuesta
    return res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado correctamente...'
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno del servidor...'
    });
  }
};

//Editar Persona
const actualizarPersona = async (req, res) => {

  try {
    const { idPersona } = req.params;
    const {
      documento,
      nombres,
      apellidos,
      telefono,
      /* estado */
    } = req.body;
    
    if (!idPersona) {

      return res.status(400).json({
        ok: false,
        mensaje:'ID de persona requerido'
      });
    }

    if (!documento || !nombres) {

      return res.status(400).json({

        ok: false,
        mensaje: 'Documento y nombres son obligatorios'

      });

    }

    const persona = await model.buscarPersonaId(idPersona);
    if (!persona) {
      return res.status(404).json({
        ok: false,
        mensaje:'La persona no existe...'
      });
    }

    const documentoExiste = await model.buscarDocumento(documento, idPersona);

    if (documentoExiste) {

      return res.status(409).json({
        ok: false,
        mensaje: 'El documento pertenece a otra persona...'
      });

    }

    const resultado = await model.actualizarPersona(
      idPersona,
      {
        documento,
        nombres,
        apellidos,
        telefono
      }
    );

    return res.json({
      ok: true,
      mensaje:'Persona actualizada correctamente...',
      data: resultado
    });


  } catch (error) {

    console.error('Error actualizar persona:',error);
    return res.status(500).json({

      ok: false,
      mensaje: 'Error interno del servidor...'

    });

  }

};

//Eliminar una persona
const eliminarPersona = async (req, res) => {

    try {
      const { idPersona } = req.params;
      if (!idPersona) {
        return res.status(400).json({
          ok: false,
          mensaje:'ID de persona requerido'
        });
      }

      const persona = await model.buscarPersonaId(idPersona);
      if (!persona) {
        return res.status(404).json({
          ok: false,
          mensaje:'La persona no existe'
        });
      }

      if (persona.estado === 'inactivo') {

        return res.status(400).json({
          ok: false,
          mensaje: 'La persona ya se encuentra inactiva'
        });
      }
      const resultado = await model.eliminarPersona(idPersona);
      return res.json({
        ok: true,
        mensaje: 'Persona eliminada correctamente',
        data: resultado
      });
    } catch (error) {

      console.error('Error eliminando persona:', error);

      return res.status(500).json({
        ok: false,
        mensaje: 'Error interno del servidor'
      });

    }

};

// ======================================================
// CONTROLADORES ADICIONALES DE MECÁNICO
// Las funciones originales de Administrador permanecen sin cambios.
// ======================================================
// ======================================================
// LISTAR PERSONAS (con búsqueda opcional)
// GET /api/personas?busqueda=texto
// ======================================================
const listarPersonasMecanico = async (req, res) => {
    try {
        const { busqueda } = req.query;

        const personas = await model.listarPersonasMecanico(busqueda || null);

        return res.json(personas);

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al listar personas'
        });
    }
};

// ======================================================
// LISTAR PERSONAS POR ROL
// GET /api/personas/rol/:idRol
// ======================================================
const listarPersonasPorRol = async (req, res) => {
    try {
        const { idRol } = req.params;

        if (!idRol) {
            return res.status(400).json({
                ok: false,
                mensaje: 'ID de rol requerido'
            });
        }

        const personas = await model.listarPersonasPorRol(idRol);

        return res.json(personas);

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al listar personas por rol'
        });
    }
};

// ======================================================
// BUSCAR PERSONA POR ID
// GET /api/personas/:id
// ======================================================
const buscarPersonaPorId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                ok: false,
                mensaje: 'ID de persona requerido'
            });
        }

        const persona = await model.buscarPersonaPorId(id);

        if (!persona) {
            return res.status(404).json({
                ok: false,
                mensaje: 'La persona no existe'
            });
        }

        return res.json({ ok: true, persona });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al buscar persona'
        });
    }
};

// ======================================================
// BUSCAR PERSONA POR DOCUMENTO
// GET /api/personas/documento/:tipoDocumento/:documento
// ======================================================
const buscarPersonaPorDocumento = async (req, res) => {
    try {
        const { tipoDocumento, documento } = req.params;

        if (!tipoDocumento || !documento) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Tipo de documento y número son obligatorios'
            });
        }

        const persona = await model.buscarPersonaPorDocumento(tipoDocumento, documento);

        if (!persona) {
            return res.status(404).json({
                ok: false,
                mensaje: 'La persona no existe'
            });
        }

        return res.json({ ok: true, persona });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al buscar persona por documento'
        });
    }
};

// ======================================================
// CONSULTAR DNI O RUC EXTERNO
// POST /api/consultarDocumento
// body: { tipoDocumento, documento }
// ======================================================
const consultarDocumentoExterno = async (req, res) => {
    const tipoDocumento = String(req.body?.tipoDocumento || '').trim().toUpperCase();
    const documento = String(req.body?.documento || '').trim();
    const longitudEsperada = tipoDocumento === 'DNI' ? 8 : tipoDocumento === 'RUC' ? 11 : 0;

    try {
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

        const respuesta = await axios.get(
            `${URL_BASE_DNIRUC}/${tipoDocumento.toLowerCase()}/${encodeURIComponent(documento)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: 'application/json'
                },
                timeout: TIEMPO_MAXIMO_CONSULTA_DNIRUC
            }
        );

        const datosProveedor = respuesta.data?.data || respuesta.data || {};
        let datos;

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

            datos = {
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

            datos = {
                tipo_documento: 'RUC',
                documento,
                razon_social: razonSocial,
                direccion: String(datosProveedor.direccion || '').trim(),
                estado: String(datosProveedor.estado || '').trim(),
                condicion: String(datosProveedor.condicion || '').trim()
            };
        }

        return res.json({ ok: true, datos });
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

// ======================================================
// REGISTRAR PERSONA
// POST /api/personas
// body: { tipo_persona, tipo_documento, documento, nombres, apellidos, correo, direccion, telefono }
// ======================================================
const registrarPersonaSinUsuario = async (req, res) => {
    try {
        const {
            tipo_persona,
            tipo_documento,
            documento,
            nombres,
            apellidos,
            correo,
            direccion,
            telefono
        } = req.body;

        // Validaciones obligatorias
        if (!tipo_documento || !documento || !nombres) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Tipo de documento, documento y nombres son obligatorios'
            });
        }

        // Verificar duplicado por documento
        const existe = await model.buscarPersonaPorDocumento(tipo_documento, documento);

        if (existe) {
            return res.status(409).json({
                ok: false,
                mensaje: 'Ya existe una persona con ese documento'
            });
        }

        const resultado = await model.registrarPersonaSinUsuario({
            tipo_persona: tipo_persona || 'NATURAL',
            tipo_documento,
            documento,
            nombres,
            apellidos: apellidos || null,
            correo: correo || null,
            direccion: direccion || null,
            telefono: telefono || null,
            estado: 'ACTIVO'
        });

        return res.status(201).json({
            ok: true,
            mensaje: 'Persona registrada correctamente',
            id_persona: resultado.insertId
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar persona'
        });
    }
};

// ======================================================
// ACTUALIZAR PERSONA
// PUT /api/personas/:id
// body: { tipo_persona, tipo_documento, documento, nombres, apellidos, correo, direccion, telefono, estado }
// ======================================================
const actualizarPersonaCompleta = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            tipo_persona,
            tipo_documento,
            documento,
            nombres,
            apellidos,
            correo,
            direccion,
            telefono,
            estado
        } = req.body;

        // Verificar existencia
        const persona = await model.buscarPersonaPorId(id);

        if (!persona) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Persona no encontrada'
            });
        }

        // Validaciones obligatorias
        if (!tipo_documento || !documento || !nombres) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Tipo de documento, documento y nombres son obligatorios'
            });
        }

        // Verificar que el documento no choque con otra persona
        const existeDocumento = await model.buscarPersonaPorDocumento(tipo_documento, documento);

        if (existeDocumento && existeDocumento.id_persona != id) {
            return res.status(409).json({
                ok: false,
                mensaje: 'El documento ya está registrado en otra persona'
            });
        }

        await model.actualizarPersonaCompleta(id, {
            tipo_persona: tipo_persona || persona.tipo_persona,
            tipo_documento,
            documento,
            nombres,
            apellidos: apellidos || null,
            correo: correo || null,
            direccion: direccion || null,
            telefono: telefono || null,
            estado: estado || persona.estado
        });

        return res.json({
            ok: true,
            mensaje: 'Persona actualizada correctamente'
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al actualizar persona'
        });
    }
};

// ======================================================
// CAMBIAR ESTADO (soft delete / reactivar)
// PATCH /api/personas/:id/estado
// body: { estado: 'ACTIVO' | 'INACTIVO' }
// ======================================================
const cambiarEstadoPersona = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!estado) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El estado es obligatorio'
            });
        }

        const persona = await model.buscarPersonaPorId(id);

        if (!persona) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Persona no encontrada'
            });
        }

        await model.cambiarEstadoPersona(id, estado);

        return res.json({
            ok: true,
            mensaje: 'Estado actualizado correctamente'
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al cambiar estado de la persona'
        });
    }
};

// ======================================================
// ELIMINAR PERSONA (físico — falla si tiene dependencias)
// DELETE /api/personas/:id
// ======================================================
const eliminarPersonaFisica = async (req, res) => {
    try {
        const { id } = req.params;

        const persona = await model.buscarPersonaPorId(id);

        if (!persona) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Persona no encontrada'
            });
        }

        await model.eliminarPersonaFisica(id);

        return res.json({
            ok: true,
            mensaje: 'Persona eliminada correctamente'
        });

    } catch (error) {
        console.error(error);

        // FK constraint: la persona tiene vehículos, usuarios, citas, etc.
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                ok: false,
                mensaje: 'No se puede eliminar: la persona tiene registros asociados. Use cambiar estado a INACTIVO.'
            });
        }

        return res.status(500).json({
            ok: false,
            mensaje: 'Error al eliminar persona'
        });
    }
};

// ======================================================
// EXPORTS
// ======================================================

// ======================================================
// LISTAR USUARIOS (con búsqueda opcional)
// GET /api/usuarios?busqueda=texto
// ======================================================
const listarUsuariosMecanico = async (req, res) => {
    try {
        const { busqueda } = req.query;

        const usuarios = await model.listarUsuariosMecanico(busqueda || null);

        return res.json(usuarios);

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al listar usuarios'
        });
    }
};

// ======================================================
// LISTAR USUARIOS POR ROL
// GET /api/usuarios/rol/:idRol
// ======================================================
const listarUsuariosPorRol = async (req, res) => {
    try {
        const { idRol } = req.params;

        if (!idRol) {
            return res.status(400).json({
                ok: false,
                mensaje: 'ID de rol requerido'
            });
        }

        const usuarios = await model.listarUsuariosPorRol(idRol);

        return res.json(usuarios);

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al listar usuarios por rol'
        });
    }
};

// ======================================================
// BUSCAR USUARIO POR ID
// GET /api/usuarios/:id
// ======================================================
const buscarUsuarioPorId = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                ok: false,
                mensaje: 'ID de usuario requerido'
            });
        }

        const usuario = await model.buscarUsuarioPorId(id);

        if (!usuario) {
            return res.status(404).json({
                ok: false,
                mensaje: 'El usuario no existe'
            });
        }

        return res.json({ ok: true, usuario });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al buscar usuario'
        });
    }
};

// ======================================================
// BUSCAR USUARIO POR NOMBRE DE USUARIO (sin password)
// GET /api/usuarios/usuario/:usuario
// ======================================================
const buscarUsuarioPorNombre = async (req, res) => {
    try {
        const { usuario } = req.params;

        if (!usuario) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Nombre de usuario requerido'
            });
        }

        const data = await model.buscarUsuarioPorNombre(usuario);

        if (!data) {
            return res.status(404).json({
                ok: false,
                mensaje: 'El usuario no existe'
            });
        }

        return res.json({ ok: true, usuario: data });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al buscar usuario'
        });
    }
};

// ======================================================
// REGISTRAR USUARIO
// POST /api/usuarios
// body: { id_persona, id_rol, usuario, password, foto_url, id_sucursales: [] }
// NOTA: el password debe venir YA HASHEADO desde controllerAuth
// ======================================================
const registrarUsuario = async (req, res) => {
    try {
        const {
            id_persona,
            id_rol,
            usuario,
            password,
            foto_url,
            id_sucursales = []
        } = req.body;

        // Validaciones obligatorias
        if (!id_persona || !id_rol || !usuario || !password) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Persona, rol, usuario y contraseña son obligatorios'
            });
        }

        // Verificar que la persona exista
        const persona = await model.buscarPersonaPorId(id_persona);

        if (!persona) {
            return res.status(404).json({
                ok: false,
                mensaje: 'La persona asociada no existe'
            });
        }

        // Verificar que la persona no tenga ya un usuario
        const existePersona = await model.buscarUsuarioPorPersona(id_persona);

        if (existePersona) {
            return res.status(409).json({
                ok: false,
                mensaje: 'La persona ya tiene un usuario registrado'
            });
        }

        // Verificar que el nombre de usuario no exista
        const existeUsuario = await model.buscarUsuarioPorNombre(usuario);

        if (existeUsuario) {
            return res.status(409).json({
                ok: false,
                mensaje: 'El nombre de usuario ya está registrado'
            });
        }

        // Verificar que el rol exista
        const rol = await model.buscarRolPorId(id_rol);

        if (!rol) {
            return res.status(404).json({
                ok: false,
                mensaje: 'El rol seleccionado no existe'
            });
        }

        const resultado = await model.registrarUsuario({
            id_persona,
            id_rol,
            usuario,
            password,               // ya hasheado desde controllerAuth
            foto_url: foto_url || null,
            estado: 'ACTIVO',
            ultimo_acceso: null
        });

        const idUsuario = resultado.insertId;

        // Asignar sucursales si se enviaron
        if (Array.isArray(id_sucursales) && id_sucursales.length > 0) {
            await model.asignarSucursalesAUsuario(idUsuario, id_sucursales);
        }

        return res.status(201).json({
            ok: true,
            mensaje: 'Usuario registrado correctamente',
            id_usuario: idUsuario
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar usuario'
        });
    }
};

// ======================================================
// ACTUALIZAR USUARIO (sin tocar password)
// PUT /api/usuarios/:id
// body: { id_rol, usuario, foto_url, estado, id_sucursales: [] }
// ======================================================
const actualizarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            id_rol,
            usuario,
            foto_url,
            estado,
            id_sucursales
        } = req.body;

        // Verificar existencia
        const usuarioActual = await model.buscarUsuarioPorId(id);

        if (!usuarioActual) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        // Validaciones obligatorias
        if (!id_rol || !usuario) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Rol y nombre de usuario son obligatorios'
            });
        }

        // Verificar que el nombre de usuario no choque con otro
        const existeUsuario = await model.buscarUsuarioPorNombre(usuario);

        if (existeUsuario && existeUsuario.id_usuario != id) {
            return res.status(409).json({
                ok: false,
                mensaje: 'El nombre de usuario ya está registrado en otro usuario'
            });
        }

        // Verificar que el rol exista
        const rol = await model.buscarRolPorId(id_rol);

        if (!rol) {
            return res.status(404).json({
                ok: false,
                mensaje: 'El rol seleccionado no existe'
            });
        }

        await model.actualizarUsuario(id, {
            id_rol,
            usuario,
            foto_url: foto_url || null,
            estado: estado || usuarioActual.estado
        });

        // Reemplazar sucursales si se enviaron
        if (Array.isArray(id_sucursales)) {
            await model.asignarSucursalesAUsuario(id, id_sucursales);
        }

        return res.json({
            ok: true,
            mensaje: 'Usuario actualizado correctamente'
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al actualizar usuario'
        });
    }
};

// ======================================================
// CAMBIAR ESTADO (soft delete / reactivar)
// PATCH /api/usuarios/:id/estado
// body: { estado: 'ACTIVO' | 'INACTIVO' }
// ======================================================
const cambiarEstadoUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!estado) {
            return res.status(400).json({
                ok: false,
                mensaje: 'El estado es obligatorio'
            });
        }

        const usuario = await model.buscarUsuarioPorId(id);

        if (!usuario) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        await model.cambiarEstadoUsuario(id, estado);

        return res.json({
            ok: true,
            mensaje: 'Estado actualizado correctamente'
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al cambiar estado del usuario'
        });
    }
};

// ======================================================
// ELIMINAR USUARIO (físico)
// DELETE /api/usuarios/:id
// ======================================================
const eliminarUsuario = async (req, res) => {
    try {
        const { id } = req.params;

        const usuario = await model.buscarUsuarioPorId(id);

        if (!usuario) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        await model.eliminarUsuario(id);

        return res.json({
            ok: true,
            mensaje: 'Usuario eliminado correctamente'
        });

    } catch (error) {
        console.error(error);

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                ok: false,
                mensaje: 'No se puede eliminar: el usuario tiene registros asociados. Use cambiar estado a INACTIVO.'
            });
        }

        return res.status(500).json({
            ok: false,
            mensaje: 'Error al eliminar usuario'
        });
    }
};

// ======================================================
// LISTAR ROLES (para poblar <select>)
// GET /api/usuarios/roles
// ======================================================
const listarRoles = async (req, res) => {
    try {
        const roles = await model.listarRoles();

        return res.json(roles);

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al listar roles'
        });
    }
};

// ======================================================
// LISTAR SUCURSALES DE UN USUARIO
// GET /api/usuarios/:id/sucursales
// ======================================================
const listarSucursalesDeUsuario = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({
                ok: false,
                mensaje: 'ID de usuario requerido'
            });
        }

        const usuario = await model.buscarUsuarioPorId(id);

        if (!usuario) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        const sucursales = await model.listarSucursalesDeUsuario(id);

        return res.json(sucursales);

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al listar sucursales del usuario'
        });
    }
};

// ======================================================
// ASIGNAR SUCURSALES A UN USUARIO (reemplaza las existentes)
// PUT /api/usuarios/:id/sucursales
// body: { id_sucursales: [1, 2] }
// ======================================================
const asignarSucursalesAUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { id_sucursales } = req.body;

        if (!Array.isArray(id_sucursales)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Debe enviar un arreglo de sucursales'
            });
        }

        const usuario = await model.buscarUsuarioPorId(id);

        if (!usuario) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Usuario no encontrado'
            });
        }

        await model.asignarSucursalesAUsuario(id, id_sucursales);

        return res.json({
            ok: true,
            mensaje: 'Sucursales asignadas correctamente',
            total: id_sucursales.length
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al asignar sucursales'
        });
    }
};

// ======================================================
// QUITAR UNA SUCURSAL A UN USUARIO
// DELETE /api/usuarios/:id/sucursales/:idSucursal
// ======================================================
const quitarSucursalAUsuario = async (req, res) => {
    try {
        const { id, idSucursal } = req.params;

        if (!idSucursal) {
            return res.status(400).json({
                ok: false,
                mensaje: 'ID de sucursal requerido'
            });
        }

        await model.quitarSucursalAUsuario(id, idSucursal);

        return res.json({
            ok: true,
            mensaje: 'Sucursal removida correctamente'
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            ok: false,
            mensaje: 'Error al quitar sucursal'
        });
    }
};

// ======================================================
// EXPORTS
// ======================================================

module.exports = {
    // Funciones originales de Administrador
    listarPersonas,
    listarUsuarios,
    registrarPersona,
    actualizarPersona,
    eliminarPersona,

    // Operaciones adicionales de personas para Mecánico
    listarPersonasMecanico,
    listarPersonasPorRol,
    buscarPersonaPorId,
    buscarPersonaPorDocumento,
    consultarDocumentoExterno,
    registrarPersonaSinUsuario,
    actualizarPersonaCompleta,
    cambiarEstadoPersona,
    eliminarPersonaFisica,

    // Operaciones adicionales de usuarios, roles y sucursales
    listarUsuariosMecanico,
    listarUsuariosPorRol,
    buscarUsuarioPorId,
    buscarUsuarioPorNombre,
    registrarUsuario,
    actualizarUsuario,
    cambiarEstadoUsuario,
    eliminarUsuario,
    listarRoles,
    listarSucursalesDeUsuario,
    asignarSucursalesAUsuario,
    quitarSucursalAUsuario
};
