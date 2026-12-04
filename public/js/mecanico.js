// Este archivo coordina las vistas del perfil mecánico y sus llamadas a la API.
// La navegación monta cada plantilla en el contenedor central; cada módulo gestiona sus propios eventos y datos.

// Crear un fragmento reutilizable para insertar varias filas al DOM en una sola operación.
const fragmento = document.createDocumentFragment();

// Capturar los accesos del menú que abren cada vista del perfil mecánico.
let btnMenuInicio = document.querySelector('#btnMenuInicio');
let btnMenuOrdenes = document.querySelector('#btnMenuOrdenes');
let btnMenuAvance = document.querySelector('#btnMenuAvance');
let btnMenuAgenda = document.querySelector('#btnMenuAgenda');
let btnMenuCotizaciones = document.querySelector('#btnMenuCotizaciones');
let btnMenuCitas = document.querySelector('#btnMenuCitas');
let btnMenuClientes = document.querySelector('#btnMenuClientes');

// Contenedor donde se monta y desmonta la vista activa.
let contenedorReactivo = document.querySelector('#contenedorReactivo');

// Plantillas HTML reutilizables para vistas, filas de tabla e ítems de formularios.
const templateDashboard = document.querySelector('#templateDashboardMecanico').content;
const templateContenedorOrdenes = document.querySelector('#templateContenedorOrdenes').content;
const templateContenedorAvance = document.querySelector('#templateContenedorMiAvance').content;
const templateContenedorAgenda = document.querySelector('#templateContenedorAgenda').content;
const templateContenedorCotizaciones = document.querySelector('#templateContenedorCotizaciones').content;
const templateContenedorCitas = document.querySelector('#templateContenedorCitas').content;
const templateContenedorClientes = document.querySelector('#templateContenedorClientes').content;
const templateFilaOrdenesDashboard = document.querySelector('#templateFilaOrdenesDashboard').content;
const templateFilaOrdenListado = document.querySelector('#templateFilaOrdenListado').content;
const templateFilaCotizacionListado = document.querySelector('#templateFilaCotizacionListado').content;
const templateFilaCliente = document.querySelector('#templateFilaCliente').content;
const templateFilaVehiculoCliente = document.querySelector('#templateFilaVehiculoCliente').content;
const templateFilaCita = document.querySelector('#templateFilaCita').content;
const templateFilaItemCotizacion = document.querySelector('#templateFilaItemCotizacion').content;
const templateItemServicioDisponible = document.querySelector('#templateItemServicioDisponible').content;
const templateItemProductoDisponible = document.querySelector('#templateItemProductoDisponible').content;
const templateOptionPersona = document.querySelector('#templateOptionPersona').content;
const templateOptionVehiculo = document.querySelector('#templateOptionVehiculo').content;

// Estado compartido en memoria mientras el mecánico usa esta página.
// Los módulos lo actualizan al cargar datos o seleccionar una orden, cita, cotización o cliente.
let listadoGeneralPersonas = [];
let listadoGeneralOrdenes = [];
let listadoGeneralCotizaciones = [];
let listadoGeneralCitas = [];
let listadoGeneralProductos = [];
let listadoGeneralServicios = [];
let itemsCotizacion = [];
let cotizacionActual = null;
let cotizacionEnEdicion = null;
let clienteCotizacionActual = null;
let vehiculoCotizacionActual = null;
let busquedaServicioCotizacion = '';
let busquedaProductoCotizacion = '';
let enviandoCotizacion = false;
let enviandoKilometrajeCotizacion = false;
let ordenActual = null;
let clienteActual = null;
let vehiculosClienteActual = [];
let documentoConsultaEnCurso = '';
let ultimoDocumentoConsultado = '';
let placaConsultaEnCurso = '';
let ultimaPlacaConsultada = '';
let itemsOT = [];
let perfilActual = null;
let mecanicoActual = null;
let sucursalActual = null;
let filtroOrdenActual = 'todas';
let busquedaOrdenListadoActual = '';
let filtroCotizacionActual = 'todas';
let busquedaCotizacionListadoActual = '';
let busquedaCitasListadoActual = '';
let enviandoCita = false;
let citaDetalleActual = null;
let cerrandoSesion = false;
let busquedaClientesListadoActual = '';
let busquedaServicioOT = '';
let busquedaProductoOT = '';
// Estado del consumo y kilometraje de la OT activa.
let consumoPendienteDeSincronizar = false;
let sincronizandoConsumo = false;
let enviandoKilometrajeOrden = false;
let consumoServidorSerializado = null;
let evidenciasGuardadas = [];
let evidenciasPendientes = [];
let idInformeOrdenActual = null;
let enviandoEvidencias = false;
let ordenHistorialActual = null;
let detallesTicketHistorial = [];
let tipoTicketHistorialActual = 'general';
let ticketPDFActualURL = null;
let ticketPDFActualNombre = 'ticket-ot.pdf';
let ticketPDFActualComprobante = null;
let ticketPDFActualTipo = 'general';
let ticketPDFActualFormato = '80mm';
let ticketPDFCargando = false;

// ============================================================
// PAGINACIÓN COMPARTIDA
// ============================================================
// Estos valores y helpers sirven a órdenes, cotizaciones, citas y clientes.
// Cada listado conserva su página y tamaño; los helpers comunes calculan rangos y actualizan controles.
const OPCIONES_POR_PAGINA = [5, 10, 25, 50];

let paginaOrdenesListado = 1;
let porPaginaOrdenesListado = leerPreferenciaPaginacion('ordenes');
let paginaCotizacionesListado = 1;
let porPaginaCotizacionesListado = leerPreferenciaPaginacion('cotizaciones');
let paginaCitasListado = 1;
let porPaginaCitasListado = leerPreferenciaPaginacion('citas');
let paginaClientesListado = 1;
let porPaginaClientesListado = leerPreferenciaPaginacion('clientes');

// Recuperar la cantidad de filas elegida para cada listado.
function leerPreferenciaPaginacion(vista) {
    try {
        const valor = Number(localStorage.getItem(`taller:porPagina:${vista}`));
        return OPCIONES_POR_PAGINA.includes(valor) ? valor : 10;
    } catch (error) {
        return 10;
    }
}

// Guardar la cantidad de filas seleccionada para la próxima visita.
function guardarPreferenciaPaginacion(vista, valor) {
    try {
        localStorage.setItem(`taller:porPagina:${vista}`, String(valor));
    } catch (error) {
        console.warn('No se pudo guardar la preferencia de paginación:', error);
    }
}

// Sincronizar el selector con la preferencia de la vista.
function sincronizarSelectorPorPagina(vista, valor) {
    const selector = document.querySelector(`.selector-por-pagina[data-vista="${vista}"]`);
    if (selector) selector.value = String(valor);
}

// Calcular los registros que corresponden a la página solicitada.
function obtenerPaginaListado(registros, paginaActual, porPagina) {
    const totalRegistros = registros.length;
    const totalPaginas = Math.max(1, Math.ceil(totalRegistros / porPagina));
    const pagina = Math.min(Math.max(1, paginaActual), totalPaginas);
    const inicio = (pagina - 1) * porPagina;
    const fin = Math.min(inicio + porPagina, totalRegistros);

    return {
        registros: registros.slice(inicio, fin),
        pagina,
        totalPaginas,
        inicio,
        fin,
        totalRegistros
    };
}

// Paginar una lista y dibujar sus filas usando el constructor propio de cada módulo.
function renderizarListadoPaginado(registros, paginaActual, porPagina, cuerpoTabla, crearFila) {
    const paginacion = obtenerPaginaListado(registros, paginaActual, porPagina);
    const filas = document.createDocumentFragment();

    paginacion.registros.forEach(registro => {
        filas.appendChild(crearFila(registro));
    });

    cuerpoTabla.replaceChildren(filas);
    return paginacion;
}

// Actualizar los datos y controles de paginación de una vista.
function actualizarPaginacionListado(paginacion, controles) {
    controles.info.textContent = paginacion.totalRegistros === 0
        ? '0–0 de 0'
        : `${paginacion.inicio + 1}–${paginacion.fin} de ${paginacion.totalRegistros}`;

    if (controles.pagina) controles.pagina.textContent = paginacion.pagina;
    if (controles.salto) {
        controles.salto.max = String(paginacion.totalPaginas);
        controles.salto.value = String(paginacion.pagina);
    }

    actualizarEstadoControlPaginacion(
        controles.anterior,
        paginacion.pagina === 1
    );
    actualizarEstadoControlPaginacion(
        controles.siguiente,
        paginacion.pagina === paginacion.totalPaginas
    );
}

// Saltar a una página ingresada por el usuario dentro de cualquier listado.
document.addEventListener('keydown', function (event) {
    const input = event.target.closest('.input-ir-pagina-listado');
    if (!input || event.key !== 'Enter') return;
    event.preventDefault();

    const vistas = {
        ordenes: {
            registros: obtenerOrdenesFiltradas,
            porPagina: () => porPaginaOrdenesListado,
            asignarPagina: pagina => { paginaOrdenesListado = pagina; },
            renderizar: listarOrdenesListado
        },
        cotizaciones: {
            registros: obtenerCotizacionesFiltradas,
            porPagina: () => porPaginaCotizacionesListado,
            asignarPagina: pagina => { paginaCotizacionesListado = pagina; },
            renderizar: listarCotizacionesListado
        },
        citas: {
            registros: () => listadoGeneralCitas.filter(cita => {
                const busqueda = busquedaCitasListadoActual.trim().toLowerCase();
                return [cita.cliente_nombres, cita.cliente_apellidos, cita.cliente_telefono, cita.placa]
                    .join(' ').toLowerCase().includes(busqueda);
            }),
            porPagina: () => porPaginaCitasListado,
            asignarPagina: pagina => { paginaCitasListado = pagina; },
            renderizar: listarCitas
        },
        clientes: {
            registros: obtenerClientesFiltrados,
            porPagina: () => porPaginaClientesListado,
            asignarPagina: pagina => { paginaClientesListado = pagina; },
            renderizar: listarClientes
        }
    };
    const vista = vistas[input.dataset.vista];
    if (!vista) return;

    const totalPaginas = Math.max(1, Math.ceil(vista.registros().length / vista.porPagina()));
    const paginaSolicitada = Math.floor(Number(input.value));
    if (!Number.isFinite(paginaSolicitada) || paginaSolicitada < 1) return;
    vista.asignarPagina(Math.min(paginaSolicitada, totalPaginas));
    vista.renderizar();
});

// Deshabilitar el control según el tipo de elemento usado por la vista.
function actualizarEstadoControlPaginacion(control, deshabilitado) {
    if (control.matches('button')) {
        control.disabled = deshabilitado;
        return;
    }

    control.closest('.page-item')?.classList.toggle('disabled', deshabilitado);
    control.setAttribute('aria-disabled', String(deshabilitado));
}

// Conectar los botones anterior y siguiente de cualquier listado paginado.
function enlazarBotonesPaginacion(anterior, siguiente, obtenerPagina, cambiarPagina, renderizar) {
    anterior.addEventListener('click', function (event) {
        event.preventDefault();
        if (obtenerPagina() <= 1) return;

        cambiarPagina(obtenerPagina() - 1);
        renderizar();
    });

    siguiente.addEventListener('click', function (event) {
        event.preventDefault();
        if (this.disabled || this.getAttribute('aria-disabled') === 'true') return;

        cambiarPagina(obtenerPagina() + 1);
        renderizar();
    });
}

// Manejadores globales de sesión: solicitan confirmación, invalidan la sesión en la API y notifican errores.
// Confirmar el cierre de sesión desde el menú lateral.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('#btnMenuCerrarSesion');
    if (!boton) return;
    event.preventDefault();
    cerrarMenuEnMovil();
    bootstrap.Modal.getOrCreateInstance(document.querySelector('#modalCerrarSesion')).show();
});

// Invalidar la cookie del backend y volver al inicio de sesión.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnConfirmarCerrarSesion');
    if (!boton || cerrandoSesion) return;
    cerrandoSesion = true;
    boton.disabled = true;
    try {
        const response = await axios.post('/api/logout');
        if (!response.data.ok) throw new Error(response.data.mensaje || 'No se pudo cerrar la sesión.');
        window.location.assign('/');
    } catch (error) {
        mostrarToast('error', 'No se pudo cerrar sesión', error.response?.data?.mensaje || error.message || 'Inténtalo nuevamente.');
        cerrandoSesion = false;
        boton.disabled = false;
    }
});

// ============================================================
// CONFIRMACIONES Y NOTIFICACIONES
// ============================================================
// Componentes visuales compartidos por todos los módulos: confirmación modal, toast y su cierre.
let resolverConfirmacionModal = null;
let toastTimeoutId = null;

// Mostrar una confirmación usando el modal compartido de la vista.
function confirmarAccionModal(opciones = {}) {
    const modal = document.querySelector('#modalConfirmarAccion');
    const titulo = document.querySelector('#modalConfirmarAccionLabel');
    const mensaje = document.querySelector('#confirmarAccionMensaje');
    const icono = document.querySelector('#confirmarAccionIcono');
    const botonConfirmar = document.querySelector('#btnConfirmarAccion');

    if (!modal || !titulo || !mensaje || !icono || !botonConfirmar) {
        return Promise.resolve(false);
    }

    if (!modal.dataset.confirmacionPreparada) {
        botonConfirmar.addEventListener('click', function () {
            if (!resolverConfirmacionModal) return;

            const resolver = resolverConfirmacionModal;
            resolverConfirmacionModal = null;
            resolver(true);
            bootstrap.Modal.getOrCreateInstance(modal).hide();
        });

        modal.addEventListener('hidden.bs.modal', function () {
            if (!resolverConfirmacionModal) return;

            const resolver = resolverConfirmacionModal;
            resolverConfirmacionModal = null;
            resolver(false);
        });

        modal.dataset.confirmacionPreparada = 'true';
    }

    titulo.textContent = opciones.titulo || 'Confirmar acción';
    mensaje.textContent = opciones.mensaje || '¿Deseas continuar?';
    botonConfirmar.textContent = opciones.textoConfirmar || 'Confirmar';
    botonConfirmar.classList.toggle('btn-accion-peligro', opciones.peligro === true);
    botonConfirmar.classList.toggle('btn-primario', opciones.peligro !== true);
    icono.classList.toggle('text-danger', opciones.peligro === true);
    icono.classList.toggle('text-primary', opciones.peligro !== true);
    icono.classList.toggle('bi-exclamation-triangle', opciones.peligro === true);
    icono.classList.toggle('bi-question-circle', opciones.peligro !== true);

    return new Promise(function (resolve) {
        resolverConfirmacionModal = resolve;
        bootstrap.Modal.getOrCreateInstance(modal).show();
    });
}

// Mostrar un mensaje temporal en el toast definido en mecanico.hbs.
function mostrarToast(tipo, titulo, mensaje) {
    const toast = document.querySelector('#toastCertificado');
    const icono = document.querySelector('#toastIcono');
    const elementoTitulo = document.querySelector('#toastTitulo');
    const elementoMensaje = document.querySelector('#toastMensaje');

    if (!toast || !icono || !elementoTitulo || !elementoMensaje) return;

    const iconosPorTipo = {
        exito: 'bi-check-circle-fill',
        error: 'bi-x-circle-fill',
        info: 'bi-info-circle-fill',
        advertencia: 'bi-exclamation-triangle-fill'
    };
    const clasesTipo = ['toast-exito', 'toast-error', 'toast-info', 'toast-advertencia'];
    const clasesIcono = [
        'bi-check-circle-fill',
        'bi-x-circle-fill',
        'bi-info-circle-fill',
        'bi-exclamation-triangle-fill'
    ];
    const tipoToast = iconosPorTipo[tipo] ? tipo : 'info';

    elementoTitulo.textContent = titulo;
    elementoMensaje.textContent = mensaje;
    toast.classList.remove(...clasesTipo);
    icono.classList.remove(...clasesIcono);
    toast.classList.add('toast-' + tipoToast);
    icono.classList.add(iconosPorTipo[tipoToast]);
    toast.classList.add('is-visible');

    if (toastTimeoutId) clearTimeout(toastTimeoutId);
    toastTimeoutId = setTimeout(function () {
        toast.classList.remove('is-visible');
        toastTimeoutId = null;
    }, 4000);
}

// Conectar el botón para cerrar manualmente el toast.
function inicializarToastCerrar() {
    const botonCerrar = document.querySelector('#toastCerrar');
    const toast = document.querySelector('#toastCertificado');
    if (!botonCerrar || !toast) return;

    botonCerrar.addEventListener('click', function () {
        toast.classList.remove('is-visible');
        if (toastTimeoutId) clearTimeout(toastTimeoutId);
        toastTimeoutId = null;
    });
}

// Arranque del perfil mecánico: carga datos base y después abre el dashboard inicial.
document.addEventListener('DOMContentLoaded', async () => {
    inicializarToastCerrar();
    await cargarPersonas();
    await cargarPerfil();
    await cargarSucursal();
    mostrarDashboard();
});

// Cargar catálogos y contexto de usuario que necesitan varios módulos.
// Estas funciones guardan las respuestas en el estado compartido definido al inicio.
// Cargar personas para usarlas en las secciones del sistema.
async function cargarPersonas() {
    try {
        const response = await axios.get('/api/listarPersonas');
        listadoGeneralPersonas = response.data;
    } catch (error) {
        console.error('Error cargando personas:', error);
    }
}

// Cargar el perfil que inició sesión y guardar el ID del mecánico.
async function cargarPerfil() {
    try {
        const response = await axios.get('/api/obtenerPerfil');

        if (!response.data.ok) {
            console.error(response.data.mensaje || 'No se pudo cargar el perfil');
            return;
        }

        perfilActual = response.data.usuario;
        mecanicoActual = perfilActual.id_mecanico;
    } catch (error) {
        console.error('Error cargando el perfil:', error);
    }
}

// Cargar las sucursales del mecánico y usar la primera como sucursal activa.
async function cargarSucursal() {
    if (!mecanicoActual) return;

    try {
        const response = await axios.get(`/api/listarSucursalesDeMecanico/${mecanicoActual}`);

        if (!response.data.ok) {
            console.error(response.data.mensaje || 'No se pudieron cargar las sucursales');
            return;
        }

        const sucursales = response.data.sucursales || [];
        sucursalActual = sucursales[0] || null;
    } catch (error) {
        console.error('Error cargando sucursales:', error);
    }
}

// Cargar las órdenes asignadas. La lista queda disponible para varias vistas.
async function cargarOrdenes() {
    if (!mecanicoActual) {
        listadoGeneralOrdenes = [];
        return;
    }

    try {
        const response = await axios.get(`/api/listarOrdenesPorMecanico/${mecanicoActual}`);

        if (!response.data.ok) {
            console.error(response.data.mensaje || 'No se pudieron cargar las órdenes');
            listadoGeneralOrdenes = [];
            return;
        }

        listadoGeneralOrdenes = response.data.ordenes || [];
    } catch (error) {
        listadoGeneralOrdenes = [];
        console.error('Error cargando órdenes:', error);
    }
}

// Cargar productos y servicios disponibles para la sucursal del mecánico.
async function cargarCatalogosOrden(idSucursal) {
    const sucursal = idSucursal || ordenActual?.id_sucursal || sucursalActual?.id_sucursal;
    if (!sucursal) return;

    try {
        const [respuestaProductos, respuestaServicios] = await Promise.all([
            axios.get(`/api/listarProductosPorSucursal/${sucursal}`),
            axios.get(`/api/listarServiciosPorSucursal/${sucursal}`)
        ]);

        listadoGeneralProductos = respuestaProductos.data.productos || [];
        listadoGeneralServicios = respuestaServicios.data.servicios || [];
    } catch (error) {
        listadoGeneralProductos = [];
        listadoGeneralServicios = [];
        console.error('Error cargando productos y servicios:', error);
    }
}

// MÓDULO DE DASHBOARD-MECÁNICO
/* ==========================================
   RENDERIZAR DASHBOARD
========================================== */
// El dashboard resume las órdenes del mecánico y da acceso a las demás vistas.

btnMenuInicio.addEventListener('click', function (event) {
    event.preventDefault();
    mostrarDashboard();
    cerrarMenuEnMovil();
});

async function mostrarDashboard() {
    // Limpiar contenedor principal.
    contenedorReactivo.innerHTML = '';

    // Clonar y renderizar la plantilla.
    const clone = templateDashboard.cloneNode(true);
    contenedorReactivo.appendChild(clone);

    // Cargar los datos del dashboard después de insertar la plantilla.
    await cargarDashboard();
}

/* --------------------------------------------- */
/* ==========================================
   CARGAR DATOS DEL DASHBOARD
========================================== */

async function cargarDashboard() {
    try {
        if (!mecanicoActual) {
            console.error('No se encontró el mecánico autenticado');
            return;
        }

        // El dashboard y el listado de órdenes usan la misma lista cargada.
        await cargarOrdenes();
        const ordenes = listadoGeneralOrdenes;

        let citas = [];
        let cotizaciones = [];

        // Citas y cotizaciones se resumen dentro de la sucursal asignada.
        if (sucursalActual) {
            const [respuestaCitas, respuestaCotizaciones] = await Promise.all([
                axios.get('/api/listarCitas', {
                    params: {
                        idSucursal: sucursalActual.id_sucursal,
                        estado: 'PENDIENTE'
                    }
                }),
                axios.get('/api/listarCotizaciones', {
                    params: {
                        idSucursal: sucursalActual.id_sucursal,
                        estado: 'PENDIENTE'
                    }
                })
            ]);

            if (respuestaCitas.data.ok) {
                citas = respuestaCitas.data.citas || [];
            }

            if (respuestaCotizaciones.data.ok) {
                cotizaciones = respuestaCotizaciones.data.cotizaciones || [];
            }
        }

        const pendientes = ordenes.filter(orden => orden.estado === 'PENDIENTE');
        const enProceso = ordenes.filter(orden => orden.estado === 'EN PROCESO');
        const ordenesAtrasadas = pendientes.filter(orden => {
            const fechaAtencion = obtenerFechaISO(orden.fecha_atencion);

            return fechaAtencion !== '' && fechaAtencion < obtenerFechaActualISO();
        });

        // =============================
        // ESTADÍSTICAS
        // =============================

        document.querySelector('#dashboardFecha').textContent =
            new Date().toLocaleDateString('es-PE', {
                day: '2-digit', month: '2-digit', year: 'numeric'
            });

        document.querySelector('#dashboardSucursal').textContent =
            sucursalActual?.nombre || 'Sin sucursal asignada';

        document.querySelector('#totalAsignadas').textContent = pendientes.length;
        document.querySelector('#totalEnProceso').textContent = enProceso.length;

        // La lista actual no devuelve fecha de finalización ni duración del trabajo.
        document.querySelector('#totalFinalizadasHoy').textContent = '—';
        document.querySelector('#tiempoPromedio').textContent = '—';

        document.querySelector('#totalOrdenesMecanico').textContent = ordenes.length;
        document.querySelector('#totalCitasPendientes').textContent = citas.length;
        document.querySelector('#totalCotizacionesPendientes').textContent = cotizaciones.length;
        document.querySelector('#totalOrdenesAtrasadas').textContent = ordenesAtrasadas.length;

        // =============================
        // TABLA DE ÓRDENES PENDIENTES
        // =============================

        renderizarOrdenesPendientes(pendientes);

    } catch (error) {
        console.error('Error cargando Dashboard:', error);
    }
}

/* -------------------------------------------------------------- */
/* ==========================================
   ÓRDENES PENDIENTES
========================================== */

function renderizarOrdenesPendientes(ordenes) {
    const tbodyOrdenesPendientes = document.querySelector('#contenedorOrdenesPendientes');
    tbodyOrdenesPendientes.innerHTML = '';

    document.querySelector('#contadorOrdenesPendientes').textContent = ordenes.length;

    if (ordenes.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');

        td.colSpan = 6;
        td.className = 'text-center text-muted py-4';
        td.textContent = 'No hay órdenes pendientes';
        tr.appendChild(td);
        tbodyOrdenesPendientes.appendChild(tr);
        return;
    }

    // Mostrar las cinco órdenes pendientes más recientes.
    ordenes.slice(0, 5).forEach(orden => {
        const clone = templateFilaOrdenesDashboard.cloneNode(true);

        clone.querySelector('.codigo-orden').textContent =
            `OT-${String(orden.id_orden_trabajo).padStart(4, '0')}`;

        clone.querySelector('.cliente-orden').textContent = [
            orden.cliente_nombres,
            orden.cliente_apellidos
        ].filter(Boolean).join(' ') || 'Sin nombre';

        clone.querySelector('.vehiculo-orden').textContent = [
            orden.placa,
            [orden.marca, orden.modelo].filter(Boolean).join(' ')
        ].filter(Boolean).join(' · ') || 'Sin vehículo';

        // La consulta actual de órdenes no devuelve el tipo de servicio.
        clone.querySelector('.servicio-orden').textContent = '—';
        clone.querySelector('.fecha-orden').textContent =
            formatearFechaDashboard(orden.fecha_atencion);

        const estado = clone.querySelector('.estado-orden');
        estado.textContent = orden.estado || 'Sin definir';
        estado.classList.add(obtenerClaseEstado(orden.estado));

        tbodyOrdenesPendientes.appendChild(clone);
    });
}

/* -------------------------------------------------------------- */
/* ==========================================
   FUNCIONES DE FECHA Y ESTADO
========================================== */

function obtenerFechaISO(fecha) {
    if (!fecha) return '';

    const valor = String(fecha);
    const coincidencia = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (coincidencia) {
        return `${coincidencia[1]}-${coincidencia[2]}-${coincidencia[3]}`;
    }

    const fechaConvertida = new Date(fecha);
    if (Number.isNaN(fechaConvertida.getTime())) return '';

    const anio = fechaConvertida.getFullYear();
    const mes = String(fechaConvertida.getMonth() + 1).padStart(2, '0');
    const dia = String(fechaConvertida.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
}

function obtenerFechaActualISO() {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
}

function formatearFechaDashboard(fecha) {
    const fechaISO = obtenerFechaISO(fecha);
    if (!fechaISO) return '—';

    const [anio, mes, dia] = fechaISO.split('-');
    return `${dia}/${mes}/${anio}`;
}

function obtenerClaseEstado(estado) {
    const clasesPorEstado = {
        'PENDIENTE': 'badge-estado-pendiente',
        'EN PROCESO': 'badge-estado-proceso',
        'FINALIZADA': 'badge-estado-finalizada',
        'CANCELADA': 'badge-estado-cancelada',
        'APROBADA': 'badge-estado-aprobada',
        'CONFIRMADA': 'badge-estado-confirmada',
        'ATENDIDA': 'badge-estado-atendida',
        'RECHAZADA': 'badge-estado-rechazada'
    };

    return clasesPorEstado[String(estado || '').toUpperCase()] || 'badge-estado-sin-definir';
}

// Cargar citas de la sucursal asignada al mecánico.
async function cargarCitas() {
    if (!sucursalActual?.id_sucursal) {
        listadoGeneralCitas = [];
        return;
    }

    try {
        const response = await axios.get('/api/listarCitas', {
            params: { idSucursal: sucursalActual.id_sucursal }
        });

        if (!response.data.ok) {
            console.error(response.data.mensaje || 'No se pudieron cargar las citas');
            listadoGeneralCitas = [];
            return;
        }

        listadoGeneralCitas = response.data.citas || [];
    } catch (error) {
        listadoGeneralCitas = [];
        console.error('Error cargando citas:', error);
    }
}

// Cargar cotizaciones de la sucursal asignada al mecánico.
async function cargarCotizaciones() {
    if (!sucursalActual?.id_sucursal) {
        listadoGeneralCotizaciones = [];
        return;
    }

    try {
        const response = await axios.get('/api/listarCotizaciones', {
            params: { idSucursal: sucursalActual.id_sucursal }
        });

        if (!response.data.ok) {
            console.error(response.data.mensaje || 'No se pudieron cargar las cotizaciones');
            listadoGeneralCotizaciones = [];
            return;
        }

        listadoGeneralCotizaciones = response.data.cotizaciones || [];
    } catch (error) {
        listadoGeneralCotizaciones = [];
        console.error('Error cargando cotizaciones:', error);
    }
}

// Recargar personas para mantener actualizado el listado de clientes.
async function cargarClientes() {
    await cargarPersonas();
}

// MÓDULO DE ÓRDENES
/* ==========================================
   LISTAR ÓRDENES DEL MECÁNICO
========================================== */
// Este módulo cubre el ciclo de una OT: listado, detalle, consumo, evidencias e historial de cierre.
// Las acciones disponibles cambian según el estado de la orden.

// Límites permitidos para las evidencias adjuntas a una OT.
const MAX_EVIDENCIAS = 20;
const MAX_MB_EVIDENCIA = 5;

// Estado temporal del modal que crea una OT desde una placa.
let vehiculoNuevaOrdenActual = null;
let origenNuevaOrdenActual = null;
let itemsNuevaOrdenActual = [];
let enviandoNuevaOrden = false;
let origenesNuevaOrdenCargados = false;
let versionOrigenNuevaOrden = 0;

btnMenuOrdenes.addEventListener('click', async function (event) {
    event.preventDefault();
    contenedorReactivo.innerHTML = '';
    const clone = templateContenedorOrdenes.cloneNode(true);
    fragmento.appendChild(clone);
    contenedorReactivo.appendChild(fragmento);

    paginaOrdenesListado = 1;
    sincronizarSelectorPorPagina('ordenes', porPaginaOrdenesListado);
    filtroOrdenActual = 'todas';
    busquedaOrdenListadoActual = '';

    enlazarFiltrosOrdenesListado();
    await cargarOrdenes();
    listarOrdenesListado();
    enlazarNuevaOrdenOT();
    cerrarMenuEnMovil();
});

// Conectar la apertura del modal y las acciones de búsqueda y creación de una OT.
function enlazarNuevaOrdenOT() {
    const botonNuevaOrden = document.querySelector('#btnNuevaOrdenListado');
    const botonBuscarVehiculo = document.querySelector('#btnBuscarVehiculoOT');
    const inputBuscarOrden = document.querySelector('#inputBuscarOrden');
    const botonCrearOrden = document.querySelector('#btnCrearOrdenDesdeVehiculo');
    const modal = document.querySelector('#modalNuevaOrdenOT');

    if (!botonNuevaOrden || !botonBuscarVehiculo || !inputBuscarOrden || !botonCrearOrden || !modal) return;

    botonNuevaOrden.addEventListener('click', function () {
        reiniciarModalNuevaOrdenOT();
        bootstrap.Modal.getOrCreateInstance(modal).show();
    });

    botonBuscarVehiculo.addEventListener('click', buscarVehiculoNuevaOrdenOT);
    inputBuscarOrden.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        buscarVehiculoNuevaOrdenOT();
    });

    botonCrearOrden.addEventListener('click', crearOrdenDesdeVehiculo);

    modal.addEventListener('hidden.bs.modal', reiniciarModalNuevaOrdenOT);
}

// Limpiar los datos transitorios para que el modal empiece vacío cada vez que se abre.
function reiniciarModalNuevaOrdenOT() {
    versionOrigenNuevaOrden += 1;
    vehiculoNuevaOrdenActual = null;
    origenNuevaOrdenActual = null;
    itemsNuevaOrdenActual = [];
    enviandoNuevaOrden = false;
    origenesNuevaOrdenCargados = false;

    const inputBuscarOrden = document.querySelector('#inputBuscarOrden');
    const inputKilometraje = document.querySelector('#inputKilometrajeNuevaOT');
    const observacion = document.querySelector('#textareaObservacionOrdenDirecta');
    const accionCrear = document.querySelector('#contenedorAccionCrearOrdenDirecta');
    const botonCrear = document.querySelector('#btnCrearOrdenDesdeVehiculo');
    const inicio = document.querySelector('#contenedorInicioNuevaOT');
    const informacion = document.querySelector('#contenedorInfoNuevaOT');
    const contenedorOrigenes = document.querySelector('#contenedorOrigenesNuevaOT');
    const listaOrigenes = document.querySelector('#listaOrigenesVehiculoOT');
    const avisoActivo = document.querySelector('#avisoOrdenActivaOT');
    const avisoPendiente = document.querySelector('#avisoCotizacionPendienteOT');
    const sinOrigen = document.querySelector('#mensajeSinOrigenVehiculoOT');
    const contenedorObservacion = document.querySelector('#contenedorObservacionOrdenDirecta');

    if (inputBuscarOrden) inputBuscarOrden.value = '';
    if (inputKilometraje) inputKilometraje.value = '';
    if (observacion) observacion.value = '';
    if (botonCrear) {
        botonCrear.disabled = false;
        botonCrear.innerHTML = '<i class="bi bi-clipboard-plus"></i> Crear OT';
    }
    accionCrear?.classList.add('d-none');
    inicio?.classList.remove('d-none');
    informacion?.classList.add('d-none');
    contenedorOrigenes?.classList.add('d-none');
    contenedorObservacion?.classList.add('d-none');
    listaOrigenes?.replaceChildren();
    avisoActivo?.classList.add('d-none');
    avisoPendiente?.classList.add('d-none');
    sinOrigen?.classList.add('d-none');

    ['vehiculoBuscadoFecha', 'vehiculoBuscadoCliente', 'vehiculoBuscadoDocumento',
        'vehiculoBuscadoDescripcion', 'vehiculoBuscadoPlaca', 'vehiculoBuscadoMecanico',
        'vehiculoBuscadoAnioColor'].forEach(id => {
        const elemento = document.querySelector(`#${id}`);
        if (elemento) elemento.textContent = '--';
    });

    actualizarResumenNuevaOrdenOT(null);
}

// Buscar el vehículo por placa y cargar las citas y cotizaciones que pueden originar su OT.
async function buscarVehiculoNuevaOrdenOT() {
    const inputBuscarOrden = document.querySelector('#inputBuscarOrden');
    const botonBuscar = document.querySelector('#btnBuscarVehiculoOT');
    const placa = inputBuscarOrden?.value.trim().toUpperCase();

    if (!placa) {
        mostrarToast('advertencia', 'Placa vacía', 'Ingrese una placa para buscar.');
        return;
    }

    if (!sucursalActual?.id_sucursal || !mecanicoActual) {
        mostrarToast('error', 'Perfil incompleto', 'No se pudo determinar el mecánico o su sucursal.');
        return;
    }

    if (botonBuscar.disabled) return;

    botonBuscar.disabled = true;
    botonBuscar.textContent = 'Buscando...';
    vehiculoNuevaOrdenActual = null;
    origenNuevaOrdenActual = null;
    itemsNuevaOrdenActual = [];
    versionOrigenNuevaOrden += 1;
    origenesNuevaOrdenCargados = false;
    document.querySelector('#btnCrearOrdenDesdeVehiculo').disabled = true;
    document.querySelector('#avisoOrdenActivaOT').classList.add('d-none');
    document.querySelector('#avisoCotizacionPendienteOT').classList.add('d-none');

    try {
        const respuesta = await axios.get(`/api/buscarVehiculoPorPlaca/${encodeURIComponent(placa)}`);
        const vehiculo = respuesta.data.vehiculo;
        if (!respuesta.data.ok || !vehiculo) {
            throw new Error(respuesta.data.mensaje || 'No se encontró el vehículo.');
        }

        vehiculoNuevaOrdenActual = vehiculo;
        mostrarVehiculoNuevaOrdenOT(vehiculo);
        await cargarOrigenesNuevaOrdenOT(vehiculo);
    } catch (error) {
        console.error('Error buscando vehículo para crear OT:', error);
        reiniciarVistaDatosNuevaOrdenOT();
        mostrarToast('error', 'No se pudo buscar el vehículo', error.response?.data?.mensaje || error.message || 'Inténtalo nuevamente.');
    } finally {
        botonBuscar.disabled = false;
        botonBuscar.textContent = 'Buscar';
    }
}

// Mostrar en el modal los datos básicos devueltos por la búsqueda de placa.
function mostrarVehiculoNuevaOrdenOT(vehiculo) {
    const nombreCliente = [vehiculo.cliente_nombres, vehiculo.cliente_apellidos].filter(Boolean).join(' ');
    const nombreMecanico = [perfilActual?.nombres, perfilActual?.apellidos].filter(Boolean).join(' ');
    const fechaActual = new Date();
    const anioColor = [vehiculo.anio, vehiculo.color].filter(Boolean).join(' / ');

    document.querySelector('#vehiculoBuscadoFecha').textContent = fechaActual.toLocaleDateString('es-PE');
    document.querySelector('#vehiculoBuscadoCliente').textContent = nombreCliente || 'Sin nombre';
    document.querySelector('#vehiculoBuscadoDocumento').textContent = vehiculo.cliente_documento || '—';
    document.querySelector('#vehiculoBuscadoDescripcion').textContent = [vehiculo.marca, vehiculo.modelo].filter(Boolean).join(' ') || 'Vehículo';
    document.querySelector('#vehiculoBuscadoPlaca').textContent = vehiculo.placa || '—';
    document.querySelector('#vehiculoBuscadoMecanico').textContent = nombreMecanico || 'Mecánico asignado';
    document.querySelector('#vehiculoBuscadoAnioColor').textContent = anioColor || '—';

    document.querySelector('#contenedorInicioNuevaOT').classList.add('d-none');
    document.querySelector('#contenedorInfoNuevaOT').classList.remove('d-none');
    document.querySelector('#contenedorAccionCrearOrdenDirecta').classList.remove('d-none');
    document.querySelector('#contenedorObservacionOrdenDirecta').classList.remove('d-none');

    const inputKilometraje = document.querySelector('#inputKilometrajeNuevaOT');
    if (inputKilometraje && vehiculo.kilometraje != null) inputKilometraje.value = vehiculo.kilometraje;
}

// Limpiar la vista de datos cuando una búsqueda no encuentra un vehículo válido.
function reiniciarVistaDatosNuevaOrdenOT() {
    vehiculoNuevaOrdenActual = null;
    origenNuevaOrdenActual = null;
    itemsNuevaOrdenActual = [];
    document.querySelector('#contenedorInicioNuevaOT')?.classList.remove('d-none');
    document.querySelector('#contenedorInfoNuevaOT')?.classList.add('d-none');
    document.querySelector('#contenedorAccionCrearOrdenDirecta')?.classList.add('d-none');
    document.querySelector('#contenedorOrigenesNuevaOT')?.classList.add('d-none');
    document.querySelector('#contenedorObservacionOrdenDirecta')?.classList.add('d-none');
    document.querySelector('#listaOrigenesVehiculoOT')?.replaceChildren();
    document.querySelector('#avisoOrdenActivaOT')?.classList.add('d-none');
    document.querySelector('#avisoCotizacionPendienteOT')?.classList.add('d-none');
    document.querySelector('#mensajeSinOrigenVehiculoOT')?.classList.add('d-none');
    actualizarResumenNuevaOrdenOT(null);
}

// Obtener los orígenes vigentes y mostrar las citas y cotizaciones para este vehículo.
async function cargarOrigenesNuevaOrdenOT(vehiculo) {
    try {
        const [respuestaCitas, respuestaCotizaciones] = await Promise.all([
            axios.get('/api/listarCitas', { params: { idSucursal: sucursalActual.id_sucursal } }),
            axios.get('/api/listarCotizaciones', { params: { idSucursal: sucursalActual.id_sucursal } })
        ]);

        if (!respuestaCitas.data.ok || !respuestaCotizaciones.data.ok) {
            throw new Error('No se pudieron consultar las citas y cotizaciones de la sucursal.');
        }

        listadoGeneralCitas = respuestaCitas.data.citas || [];
        listadoGeneralCotizaciones = respuestaCotizaciones.data.cotizaciones || [];
        origenesNuevaOrdenCargados = true;
    } catch (error) {
        listadoGeneralCitas = [];
        listadoGeneralCotizaciones = [];
        document.querySelector('#btnCrearOrdenDesdeVehiculo').disabled = true;
        document.querySelector('#contenedorOrigenesNuevaOT').classList.remove('d-none');
        document.querySelector('#mensajeSinOrigenVehiculoOT').classList.add('d-none');
        mostrarToast('error', 'No se pudieron cargar los orígenes', error.response?.data?.mensaje || error.message || 'Inténtalo nuevamente.');
        return;
    }

    const sucursalId = Number(sucursalActual.id_sucursal);
    const vehiculoId = Number(vehiculo.id_vehiculo);
    const personaId = Number(vehiculo.id_persona);
    const citasDisponibles = listadoGeneralCitas.filter(cita =>
        Number(cita.id_vehiculo) === vehiculoId &&
        Number(cita.id_persona) === personaId &&
        Number(cita.id_sucursal) === sucursalId &&
        ['PENDIENTE', 'CONFIRMADA'].includes(String(cita.estado || '').toUpperCase()) &&
        Number(cita.tiene_ot) !== 1
    );
    const cotizaciones = listadoGeneralCotizaciones.filter(cotizacion =>
        Number(cotizacion.id_vehiculo) === vehiculoId &&
        Number(cotizacion.id_persona) === personaId &&
        Number(cotizacion.id_sucursal) === sucursalId &&
        Number(cotizacion.tiene_ot) !== 1
    );
    const cotizacionesAprobadas = cotizaciones.filter(cotizacion =>
        String(cotizacion.estado || '').toUpperCase() === 'APROBADA'
    );
    const cotizacionPendiente = cotizaciones.some(cotizacion =>
        String(cotizacion.estado || '').toUpperCase() === 'PENDIENTE'
    );

    const contenedorOrigenes = document.querySelector('#contenedorOrigenesNuevaOT');
    const listaOrigenes = document.querySelector('#listaOrigenesVehiculoOT');
    const tieneOrdenActiva = Number(vehiculo.tiene_orden_activa) === 1;
    contenedorOrigenes.classList.remove('d-none');
    listaOrigenes.replaceChildren();
    document.querySelector('#avisoOrdenActivaOT').classList.toggle('d-none', !tieneOrdenActiva);
    document.querySelector('#avisoOrdenActivaOT span').textContent =
        tieneOrdenActiva ? 'Este vehículo ya tiene una OT pendiente o en proceso.' : '';
    document.querySelector('#avisoCotizacionPendienteOT').classList.toggle('d-none', !cotizacionPendiente);
    document.querySelector('#textoCotizacionPendienteOT').textContent = cotizacionPendiente
        ? 'Hay cotizaciones pendientes, pero solo una cotización aprobada puede convertirse en OT.'
        : '';
    document.querySelector('#mensajeSinOrigenVehiculoOT').classList.toggle('d-none', citasDisponibles.length > 0 || cotizacionesAprobadas.length > 0);
    document.querySelector('#btnCrearOrdenDesdeVehiculo').disabled = tieneOrdenActiva || !origenesNuevaOrdenCargados;

    if (citasDisponibles.length > 0) {
        listaOrigenes.appendChild(crearGrupoOrigenNuevaOrdenOT(
            'Citas disponibles', 'cita', citasDisponibles,
            cita => `Cita · ${formatearFechaDashboard(cita.fecha_cita)}${cita.motivo ? ` · ${cita.motivo}` : ''}`,
            cita => `CIT-${String(cita.id_cita).padStart(4, '0')}`
        ));
    }

    if (cotizacionesAprobadas.length > 0) {
        listaOrigenes.appendChild(crearGrupoOrigenNuevaOrdenOT(
            'Cotizaciones aprobadas', 'cotizacion', cotizacionesAprobadas,
            cotizacion => `S/ ${Number(cotizacion.monto_cotizacion || 0).toFixed(2)} · ${formatearFechaDashboard(cotizacion.fecha_cotizacion)}`,
            cotizacion => `COT-${String(cotizacion.id_cotizacion).padStart(4, '0')}`
        ));
    }

    if (tieneOrdenActiva) {
        origenNuevaOrdenActual = null;
        actualizarResumenNuevaOrdenOT(null);
    } else if (citasDisponibles.length === 1 && cotizacionesAprobadas.length === 0) {
        seleccionarOrigenNuevaOrdenOT('cita', citasDisponibles[0]);
    } else if (citasDisponibles.length === 0 && cotizacionesAprobadas.length === 1) {
        seleccionarOrigenNuevaOrdenOT('cotizacion', cotizacionesAprobadas[0]);
    } else if (citasDisponibles.length === 0 && cotizacionesAprobadas.length === 0) {
        seleccionarOrigenNuevaOrdenOT('directa', null);
    }
}

// Crear un grupo de opciones con el formato visual que ya usa el modal de OT.
function crearGrupoOrigenNuevaOrdenOT(titulo, tipo, registros, obtenerDetalle, obtenerCodigo) {
    const grupo = document.createElement('div');
    grupo.className = 'grupo-origen-ot';
    const encabezado = document.createElement('p');
    encabezado.className = 'grupo-origen-ot-titulo';
    encabezado.textContent = titulo;
    const lista = document.createElement('div');
    lista.className = 'grupo-origen-ot-lista';

    registros.forEach(registro => {
        const etiqueta = document.createElement('label');
        etiqueta.className = 'opcion-origen-ot';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'origenNuevaOrdenOT';
        radio.value = `${tipo}:${registro[tipo === 'cita' ? 'id_cita' : 'id_cotizacion']}`;
        radio.addEventListener('change', function () {
            seleccionarOrigenNuevaOrdenOT(tipo, registro);
        });
        const icono = document.createElement('i');
        icono.className = `bi ${tipo === 'cita' ? 'bi-calendar-check' : 'bi-file-earmark-check'} opcion-origen-ot-icono`;
        const texto = document.createElement('span');
        texto.className = 'opcion-origen-ot-texto';
        const codigo = document.createElement('strong');
        codigo.textContent = obtenerCodigo(registro);
        const detalle = document.createElement('small');
        detalle.textContent = obtenerDetalle(registro);
        texto.append(codigo, detalle);
        etiqueta.append(radio, icono, texto);
        lista.appendChild(etiqueta);
    });

    grupo.append(encabezado, lista);
    return grupo;
}

// Guardar la cita, cotización o alta directa seleccionada y actualizar el resumen.
async function seleccionarOrigenNuevaOrdenOT(tipo, origen) {
    const versionOrigen = ++versionOrigenNuevaOrden;
    origenNuevaOrdenActual = tipo === 'directa' ? { tipo, registro: null } : { tipo, registro: origen };
    itemsNuevaOrdenActual = [];
    const botonCrear = document.querySelector('#btnCrearOrdenDesdeVehiculo');
    if (botonCrear) botonCrear.disabled = tipo === 'cotizacion';

    document.querySelectorAll('#listaOrigenesVehiculoOT .opcion-origen-ot')
        .forEach(opcion => opcion.classList.toggle('is-seleccionada', opcion.querySelector('input')?.checked));

    const observacion = document.querySelector('#textareaObservacionOrdenDirecta');
    if (observacion && !observacion.value.trim() && origen) {
        observacion.value = tipo === 'cita' ? (origen.motivo || '') : (origen.observacion || '');
    }

    if (tipo === 'cotizacion') {
        try {
            const respuesta = await axios.get(`/api/buscarCotizacionConDetalle/${origen.id_cotizacion}`);
            if (versionOrigen !== versionOrigenNuevaOrden) return;
            const detalle = respuesta.data.cotizacion;
            if (!respuesta.data.ok || !detalle || String(detalle.estado || '').toUpperCase() !== 'APROBADA' || Number(detalle.tiene_ot) === 1 ||
                Number(detalle.id_vehiculo) !== Number(vehiculoNuevaOrdenActual?.id_vehiculo) ||
                Number(detalle.id_persona) !== Number(vehiculoNuevaOrdenActual?.id_persona) ||
                Number(detalle.id_sucursal) !== Number(sucursalActual?.id_sucursal)) {
                throw new Error('La cotización ya no está disponible para esta orden. Actualice la búsqueda.');
            }

            origenNuevaOrdenActual.registro = detalle;
            itemsNuevaOrdenActual = (detalle.items || []).map(item => ({
                id_producto: item.id_producto || null,
                id_servicio: item.id_servicio || null,
                cantidad: Number(item.cantidad),
                precio_unitario: Number(item.precio_unitario),
                subtotal: Number(item.subtotal),
                observacion: item.observacion || null
            }));

            const inputKilometraje = document.querySelector('#inputKilometrajeNuevaOT');
            if (inputKilometraje && detalle.kilometraje != null) inputKilometraje.value = detalle.kilometraje;
            actualizarResumenNuevaOrdenOT(detalle);
            if (botonCrear) botonCrear.disabled = Number(vehiculoNuevaOrdenActual?.tiene_orden_activa) === 1;
        } catch (error) {
            if (versionOrigen !== versionOrigenNuevaOrden) return;
            origenNuevaOrdenActual = null;
            itemsNuevaOrdenActual = [];
            actualizarResumenNuevaOrdenOT(null);
            mostrarToast('error', 'Cotización no disponible', error.response?.data?.mensaje || error.message);
        }
        return;
    }

    if (tipo === 'cita' && origen?.motivo && observacion && !observacion.value.trim()) {
        observacion.value = origen.motivo;
    }
    if (botonCrear) botonCrear.disabled = Number(vehiculoNuevaOrdenActual?.tiene_orden_activa) === 1;
    actualizarResumenNuevaOrdenOT(null);
}

// Reflejar los montos de la cotización elegida; una cita o alta directa parte en cero.
function actualizarResumenNuevaOrdenOT(cotizacion) {
    const subtotal = Number(cotizacion?.subtotal || 0);
    const igv = Number(cotizacion?.igv || 0);
    const total = Number(cotizacion?.monto_cotizacion || 0);
    document.querySelector('#resumenSubtotalNuevaOT').textContent = `S/ ${subtotal.toFixed(2)}`;
    document.querySelector('#resumenIGVNuevaOT').textContent = `S/ ${igv.toFixed(2)}`;
    document.querySelector('#resumenTotalNuevaOT').textContent = `S/ ${total.toFixed(2)}`;
}

// Validar los campos del modal y registrar la OT vinculada al origen elegido.
async function crearOrdenDesdeVehiculo() {
    if (!vehiculoNuevaOrdenActual || !origenNuevaOrdenActual || !origenesNuevaOrdenCargados || enviandoNuevaOrden) {
        mostrarToast('advertencia', 'Completa el origen', 'Busca un vehículo y selecciona una cita, cotización aprobada o alta directa.');
        return;
    }

    const inputKilometraje = document.querySelector('#inputKilometrajeNuevaOT');
    const kilometrajeTexto = inputKilometraje?.value.trim() || '';
    const kilometraje = kilometrajeTexto === '' ? null : Number(kilometrajeTexto);
    if (kilometraje !== null && (!Number.isSafeInteger(kilometraje) || kilometraje < 0 || kilometraje > 4294967295)) {
        mostrarToast('advertencia', 'Kilometraje inválido', 'Ingrese un número entero entre 0 y 4294967295.');
        inputKilometraje?.focus();
        return;
    }

    const sucursalId = Number(sucursalActual?.id_sucursal);
    const vehiculo = vehiculoNuevaOrdenActual;
    const origen = origenNuevaOrdenActual;
    const payload = {
        id_persona: Number(vehiculo.id_persona),
        id_sucursal: sucursalId,
        id_vehiculo: Number(vehiculo.id_vehiculo),
        kilometraje,
        observacion: document.querySelector('#textareaObservacionOrdenDirecta')?.value.trim() || null,
        fecha_atencion: obtenerFechaActualISO(),
        ids_mecanicos: [Number(mecanicoActual)],
        items: origen.tipo === 'cotizacion' ? itemsNuevaOrdenActual : []
    };

    if (origen.tipo === 'cita') payload.id_cita = Number(origen.registro.id_cita);
    if (origen.tipo === 'cotizacion') payload.id_cotizacion = Number(origen.registro.id_cotizacion);
    if (origen.tipo === 'directa') payload.crear_cita_automatica = true;

    const botonCrear = document.querySelector('#btnCrearOrdenDesdeVehiculo');
    enviandoNuevaOrden = true;
    botonCrear.disabled = true;
    botonCrear.innerHTML = '<span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>Creando...';

    try {
        const respuesta = await axios.post('/api/registrarOrden', payload);
        if (!respuesta.data.ok) throw new Error(respuesta.data.mensaje || 'No se pudo registrar la orden.');

        await cargarOrdenes();
        listarOrdenesListado();
        bootstrap.Modal.getOrCreateInstance(document.querySelector('#modalNuevaOrdenOT')).hide();
        mostrarToast('exito', 'OT creada', respuesta.data.mensaje || `Se creó la orden OT-${String(respuesta.data.id_orden_trabajo).padStart(4, '0')}.`);
    } catch (error) {
        console.error('Error creando OT desde vehículo:', error);
        mostrarToast('error', 'No se pudo crear la OT', error.response?.data?.mensaje || error.message || 'Inténtalo nuevamente.');
        enviandoNuevaOrden = false;
        botonCrear.disabled = false;
        botonCrear.innerHTML = '<i class="bi bi-clipboard-plus"></i> Crear OT';
    }
}

// Conectar filtros, búsqueda, paginación y cantidad de filas.
function enlazarFiltrosOrdenesListado() {
    const botonesFiltro = document.querySelectorAll('#ordenes .filtro-orden-listado');
    const inputBuscar = document.querySelector('#inputBuscarOrdenListado');
    const selectorPorPagina = document.querySelector('#porPaginaOrdenesListado');
    const botonAnterior = document.querySelector('#btnOrdenesListadoAnterior');
    const botonSiguiente = document.querySelector('#btnOrdenesListadoSiguiente');

    botonesFiltro.forEach(boton => {
        boton.addEventListener('click', function () {
            botonesFiltro.forEach(item => item.classList.remove('active'));
            this.classList.add('active');
            filtroOrdenActual = this.dataset.filtro || 'todas';
            paginaOrdenesListado = 1;
            listarOrdenesListado();
        });
    });

    inputBuscar.addEventListener('input', function () {
        busquedaOrdenListadoActual = this.value.trim().toLowerCase();
        paginaOrdenesListado = 1;
        listarOrdenesListado();
    });

    selectorPorPagina.addEventListener('change', function () {
        porPaginaOrdenesListado = parseInt(this.value, 10) || 10;
        guardarPreferenciaPaginacion('ordenes', porPaginaOrdenesListado);
        paginaOrdenesListado = 1;
        listarOrdenesListado();
    });

    enlazarBotonesPaginacion(
        botonAnterior,
        botonSiguiente,
        () => paginaOrdenesListado,
        pagina => { paginaOrdenesListado = pagina; },
        listarOrdenesListado
    );
}

// Aplicar estado y búsqueda por placa sobre la lista compartida.
function obtenerOrdenesFiltradas() {
    return listadoGeneralOrdenes.filter(orden => {
        const estado = String(orden.estado || '').toUpperCase();
        const placa = String(orden.placa || '').toLowerCase();

        const coincideEstado = filtroOrdenActual === 'todas' ||
            (filtroOrdenActual === 'pendiente' && estado === 'PENDIENTE') ||
            (filtroOrdenActual === 'proceso' && estado === 'EN PROCESO') ||
            (filtroOrdenActual === 'finalizada' && estado === 'FINALIZADA');

        const coincideBusqueda = !busquedaOrdenListadoActual ||
            placa.includes(busquedaOrdenListadoActual);

        return coincideEstado && coincideBusqueda;
    });
}

// Construir una fila de OT y exponer sus acciones según el estado de la orden.
function crearFilaOrdenListado(orden) {
    const fila = templateFilaOrdenListado.cloneNode(true);

    fila.querySelector('.codigo-orden').textContent =
        `OT-${String(orden.id_orden_trabajo).padStart(4, '0')}`;
    fila.querySelector('.fecha-orden').textContent = formatearFechaDashboard(orden.fecha_atencion);
    fila.querySelector('.cliente-orden').textContent = [
        orden.cliente_nombres,
        orden.cliente_apellidos
    ].filter(Boolean).join(' ') || 'Sin nombre';
    fila.querySelector('.vehiculo-orden').textContent = [
        orden.placa,
        [orden.marca, orden.modelo].filter(Boolean).join(' ')
    ].filter(Boolean).join(' · ') || 'Sin vehículo';
    fila.querySelector('.descripcion-orden').textContent = orden.observacion || '—';

    const badgeEstado = fila.querySelector('.estado-orden');
    badgeEstado.textContent = orden.estado || 'Sin definir';
    badgeEstado.className = 'estado-orden badge badge-estado ' + obtenerClaseEstado(orden.estado);

    const botonAbrir = fila.querySelector('.btn-abrir-orden-listado');
    const botonHistorial = fila.querySelector('.btn-ver-historial');
    const botonComprobante = fila.querySelector('.btn-vista-comprobante-historial');
    const estadoOrden = String(orden.estado || '').toUpperCase();

    if (['PENDIENTE', 'EN PROCESO'].includes(estadoOrden)) {
        botonAbrir.dataset.id = orden.id_orden_trabajo;
        botonAbrir.title = estadoOrden === 'PENDIENTE' ? 'Iniciar orden' : 'Continuar orden';
        botonAbrir.setAttribute('aria-label', botonAbrir.title);
    } else {
        botonAbrir.classList.add('d-none');
    }

    if (estadoOrden === 'FINALIZADA') {
        botonHistorial.dataset.id = orden.id_orden_trabajo;
        botonHistorial.classList.remove('d-none');
        botonComprobante.dataset.id = orden.id_orden_trabajo;
        botonComprobante.classList.remove('d-none');
    } else {
        botonHistorial.classList.add('d-none');
        botonComprobante.classList.add('d-none');
    }

    return fila;
}

// Pintar la página actual de órdenes en la tabla.
function listarOrdenesListado() {
    const tbodyOrdenesListado = document.querySelector('#tablaOrdenesListado');
    const mensajeVacio = document.querySelector('#vacioOrdenesListado');
    const contador = document.querySelector('#contadorOrdenesListado');
    const botonAnterior = document.querySelector('#btnOrdenesListadoAnterior');
    const botonSiguiente = document.querySelector('#btnOrdenesListadoSiguiente');
    const ordenes = obtenerOrdenesFiltradas();
    const paginacion = renderizarListadoPaginado(
        ordenes,
        paginaOrdenesListado,
        porPaginaOrdenesListado,
        tbodyOrdenesListado,
        crearFilaOrdenListado
    );

    paginaOrdenesListado = paginacion.pagina;
    contador.textContent = paginacion.totalRegistros;
    mensajeVacio.classList.toggle('d-none', paginacion.totalRegistros > 0);
    actualizarPaginacionListado(paginacion, {
        info: document.querySelector('#infoPaginacionOrdenesListado'),
        pagina: document.querySelector('#paginaOrdenesListado'),
        salto: document.querySelector('.input-ir-pagina-listado[data-vista="ordenes"]'),
        anterior: botonAnterior,
        siguiente: botonSiguiente
    });
}

/* ==========================================
   ABRIR Y CONSULTAR UNA OT ACTIVA
========================================== */
// Al abrir una OT se recupera su detalle, se restaura el consumo local disponible y se carga su informe.

// Abrir el detalle de una OT pendiente o en proceso.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.btn-abrir-orden-listado');
    if (!boton) return;

    const idOrden = boton.dataset.id;
    if (!idOrden) return;

    await cargarDetalleOrden(idOrden);
});

// Consultar el detalle completo y mostrarlo en el modal existente.
async function cargarDetalleOrden(idOrden) {
    try {
        const response = await axios.get(`/api/buscarOrdenConDetalle/${idOrden}`);

        if (!response.data.ok || !response.data.orden) {
            const mensaje = response.data.mensaje || 'No se pudo cargar la orden';
            console.error(mensaje);
            mostrarToast('error', 'No se pudo cargar la orden', mensaje);
            return;
        }

        ordenActual = response.data.orden;
        const consumoServidor = (ordenActual.detalles || []).map(detalle => ({
            id_producto: detalle.id_producto,
            id_servicio: detalle.id_servicio,
            tipo: detalle.tipo,
            descripcion: detalle.descripcion,
            cantidad: Number(detalle.cantidad),
            precio_unitario: Number(detalle.precio_unitario),
            subtotal: Number(detalle.subtotal)
        }));

        consumoServidorSerializado = JSON.stringify(construirPayloadDesdeItems(consumoServidor));
        const consumoGuardadoLocal = leerConsumoLocal(ordenActual.id_orden_trabajo);
        itemsOT = ordenActual.estado === 'EN PROCESO' && consumoGuardadoLocal
            ? consumoGuardadoLocal
            : consumoServidor;

        consumoPendienteDeSincronizar = false;
        if (ordenActual.estado === 'EN PROCESO' &&
            JSON.stringify(construirPayloadConsumo()) !== consumoServidorSerializado) {
            consumoPendienteDeSincronizar = true;
        } else if (ordenActual.estado === 'EN PROCESO') {
            eliminarConsumoLocal(ordenActual.id_orden_trabajo);
        }

        if (ordenActual.estado !== 'EN PROCESO') {
            eliminarConsumoLocal(ordenActual.id_orden_trabajo);
        }

        busquedaServicioOT = '';
        busquedaProductoOT = '';
        mostrarMensajeConsumo('');

        if (ordenActual.estado === 'EN PROCESO') {
            await cargarCatalogosOrden(ordenActual.id_sucursal);
        }

        pintarDetalleOrden(ordenActual);
        aplicarEstadoAccionesOrden(ordenActual);
        await cargarInformePorOrden(ordenActual.id_orden_trabajo);
        pintarEvidenciasOT();

        const modal = document.querySelector('#modalGestionOrdenes');
        bootstrap.Modal.getOrCreateInstance(modal).show();
    } catch (error) {
        console.error('Error cargando el detalle de la orden:', error);
        mostrarToast('error', 'No se pudo cargar la orden', error.response?.data?.mensaje || 'Ocurrió un error al cargar el detalle.');
    }
}

// Pintar los datos de cabecera de la OT seleccionada.
function pintarDetalleOrden(orden) {
    document.querySelector('#consumoOrdenCodigo').textContent =
        `OT-${String(orden.id_orden_trabajo).padStart(4, '0')}`;
    document.querySelector('#consumoOrdenFecha').textContent =
        formatearFechaDashboard(orden.fecha_atencion);
    document.querySelector('#consumoOrdenCliente').textContent = [
        orden.cliente_nombres,
        orden.cliente_apellidos
    ].filter(Boolean).join(' ') || '—';
    document.querySelector('#consumoOrdenDocumento').textContent = orden.documento || '—';
    document.querySelector('#consumoOrdenVehiculo').textContent = [
        orden.placa,
        [orden.marca, orden.modelo].filter(Boolean).join(' ')
    ].filter(Boolean).join(' · ') || '—';
    document.querySelector('#consumoOrdenKilometraje').textContent =
        orden.kilometraje == null ? 'Sin registrar' : `${Number(orden.kilometraje).toLocaleString('es-PE')} km`;
    document.querySelector('#inputKilometrajeOrden').value = orden.kilometraje ?? '';
    document.querySelector('#estadoKilometrajeOrden').textContent = '';
    document.querySelector('#consumoOrdenMecanico').textContent = (orden.mecanicos || [])
        .map(mecanico => `${mecanico.nombres || ''} ${mecanico.apellidos || ''}`.trim())
        .filter(Boolean).join(', ') || '—';
    document.querySelector('#consumoOrdenServicio').textContent = orden.observacion || '—';
    document.querySelector('#consumoOrdenDescripcion').value = orden.observacion || '';

    const badge = document.querySelector('#consumoOrdenEstado');
    badge.textContent = orden.estado || 'Sin definir';
    badge.className = 'badge badge-estado ' + obtenerClaseEstado(orden.estado) + ' badge-estado-compacto';

    document.querySelector('#contenedorInfoOrden').classList.remove('d-none');
    document.querySelector('#contenedorVacioOrden').classList.add('d-none');
    document.querySelector('#contenedorObservacionOrdenActual').classList.remove('d-none');
    document.querySelector('#contenedorAccionesOrden').classList.remove('d-none');

    const inputServicio = document.querySelector('#inputBuscarServicioOT');
    const inputProducto = document.querySelector('#inputBuscarProductoOT');
    if (inputServicio) inputServicio.value = '';
    if (inputProducto) inputProducto.value = '';

    document.querySelector('#contenedorConsumoActivo').classList.remove('d-none');
    document.querySelector('#contenedorVacioConsumo').classList.add('d-none');
    poblarListasOT();
    listarItemsOT();
    recalcularTotalesOT();
}

// Las evidencias ya enviadas se consultan al backend; las nuevas permanecen pendientes hasta guardarlas.
// Cargar el informe y las evidencias asociadas a la orden activa.
async function cargarInformePorOrden(idOrden) {
    evidenciasGuardadas = [];
    evidenciasPendientes.forEach(evidencia => URL.revokeObjectURL(evidencia.urlPreview));
    evidenciasPendientes = [];
    idInformeOrdenActual = null;

    try {
        const response = await axios.get(`/api/buscarInform ePorOrden/${idOrden}`);
        const informe = response.data.ok ? response.data.informe : null;
        if (!informe) return;

        idInformeOrdenActual = informe.id_informe;
        evidenciasGuardadas = informe.evidencias || [];
    } catch (error) {
        if (error.response?.status !== 404) {
            console.error('Error cargando las evidencias de la orden:', error);
        }
    }
}

// Mostrar evidencias guardadas y archivos que todavía no se han enviado.
function pintarEvidenciasOT() {
    const album = document.querySelector('#albumEvidencias');
    const contenedorVacio = document.querySelector('#contenedorVacioEvidencias');
    const footer = document.querySelector('#contenedorFooterEvidencias');
    const input = document.querySelector('#inputEvidencias');
    if (!album || !contenedorVacio || !footer) return;

    album.innerHTML = '';
    const total = evidenciasGuardadas.length + evidenciasPendientes.length;
    album.classList.toggle('d-none', total === 0);
    contenedorVacio.classList.toggle('d-none', total > 0);
    footer.classList.toggle('d-none', evidenciasPendientes.length === 0);
    document.querySelector('#contadorEvidencias').textContent = String(total);

    const templateGuardada = document.querySelector('#templateEvidenciaGuardada').content;
    evidenciasGuardadas.forEach(evidencia => {
        const clone = templateGuardada.cloneNode(true);
        clone.querySelector('.evidencia-card-img').src = evidencia.url_archivo || '';
        clone.querySelector('.evidencia-card-desc').textContent = evidencia.descripcion || '';
        clone.querySelector('.evidencia-card-fecha').textContent = evidencia.fecha_registro
            ? formatearFechaDashboard(evidencia.fecha_registro)
            : '';
        const boton = clone.querySelector('.evidencia-card-quitar');
        boton.dataset.id = evidencia.id_evidencia;
        boton.classList.add('btn-eliminar-evidencia');
        boton.disabled = ordenActual?.estado !== 'EN PROCESO';
        album.appendChild(clone);
    });

    const templatePendiente = document.querySelector('#templateEvidenciaPendiente').content;
    evidenciasPendientes.forEach((evidencia, index) => {
        const clone = templatePendiente.cloneNode(true);
        clone.querySelector('.evidencia-card-img').src = evidencia.urlPreview;
        const boton = clone.querySelector('.evidencia-card-quitar');
        boton.dataset.index = index;
        boton.classList.add('btn-quitar-evidencia-pendiente');
        album.appendChild(clone);
    });

    if (input && ordenActual?.estado !== 'EN PROCESO') input.value = '';
}

// Abrir el selector de imágenes solo mientras la OT está en proceso.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('#btnSubirEvidencias');
    if (!boton || !ordenActual) return;
    if (ordenActual.estado !== 'EN PROCESO') {
        mostrarToast('advertencia', 'No permitido', 'Solo puede subir evidencias cuando la orden está EN PROCESO.');
        return;
    }
    document.querySelector('#inputEvidencias')?.click();
});

// Validar imágenes y límite de veinte evidencias por OT.
document.addEventListener('change', function (event) {
    const input = event.target.closest('#inputEvidencias');
    if (!input || !ordenActual) return;
    if (ordenActual.estado !== 'EN PROCESO') {
        input.value = '';
        mostrarToast('advertencia', 'No permitido', 'Solo puede subir evidencias cuando la orden está EN PROCESO.');
        return;
    }

    const disponibles = MAX_EVIDENCIAS - evidenciasGuardadas.length - evidenciasPendientes.length;
    const archivos = [...input.files];
    const titulo = document.querySelector('#inputTituloEvidencia').value.trim();
    const descripcion = document.querySelector('#textareaDescripcionEvidencia').value.trim();
    let agregadas = 0;
    archivos.forEach(archivo => {
        if (!archivo.type.startsWith('image/')) {
            mostrarToast('advertencia', 'Archivo no válido', `${archivo.name} no es una imagen.`);
            return;
        }
        if (archivo.size <= 0) {
            mostrarToast('advertencia', 'Archivo vacío', `${archivo.name} no contiene datos.`);
            return;
        }
        if (archivo.size > MAX_MB_EVIDENCIA * 1024 * 1024) {
            mostrarToast('advertencia', 'Archivo muy grande', `${archivo.name} supera ${MAX_MB_EVIDENCIA} MB.`);
            return;
        }
        if (agregadas >= disponibles) {
            mostrarToast('advertencia', 'Límite de evidencias', `Máximo ${MAX_EVIDENCIAS} evidencias por orden de trabajo.`);
            return;
        }

        evidenciasPendientes.push({ archivo, titulo, descripcion, urlPreview: URL.createObjectURL(archivo) });
        agregadas += 1;
    });
    document.querySelector('#inputTituloEvidencia').value = '';
    document.querySelector('#textareaDescripcionEvidencia').value = '';
    input.value = '';
    pintarEvidenciasOT();
});

// Retirar una imagen pendiente o eliminar una evidencia ya guardada.
document.addEventListener('click', async function (event) {
    const botonPendiente = event.target.closest('.btn-quitar-evidencia-pendiente');
    if (botonPendiente) {
        const [evidencia] = evidenciasPendientes.splice(Number(botonPendiente.dataset.index), 1);
        if (evidencia) URL.revokeObjectURL(evidencia.urlPreview);
        pintarEvidenciasOT();
        return;
    }

    const boton = event.target.closest('.btn-eliminar-evidencia');
    if (!boton || !ordenActual) return;
    if (ordenActual.estado !== 'EN PROCESO') {
        mostrarToast('advertencia', 'No permitido', 'Solo puede eliminar evidencias cuando la orden está EN PROCESO.');
        return;
    }
    const confirmar = await confirmarAccionModal({
        titulo: 'Eliminar evidencia',
        mensaje: '¿Deseas eliminar esta imagen de la orden?',
        textoConfirmar: 'Eliminar',
        peligro: true
    });
    if (!confirmar) return;

    try {
        const response = await axios.delete(`/api/eliminarEvidencia/${boton.dataset.id}`);
        if (!response.data.ok) throw new Error(response.data.mensaje || 'No se pudo eliminar la evidencia.');
        await cargarInformePorOrden(ordenActual.id_orden_trabajo);
        pintarEvidenciasOT();
        mostrarToast('exito', 'Evidencia eliminada', response.data.mensaje || 'La imagen se eliminó correctamente.');
    } catch (error) {
        mostrarToast('error', 'No se pudo eliminar', error.response?.data?.mensaje || error.message || 'Ocurrió un error al eliminar la imagen.');
    }
});

// Guardar las imágenes pendientes usando el informe asociado a la OT.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnGuardarEvidencias');
    if (!boton || !ordenActual || enviandoEvidencias) return;
    if (ordenActual.estado !== 'EN PROCESO') {
        mostrarToast('advertencia', 'No permitido', 'Solo puede guardar evidencias cuando la orden está EN PROCESO.');
        return;
    }
    if (evidenciasPendientes.length === 0) {
        mostrarToast('advertencia', 'Sin evidencias', 'Selecciona al menos una imagen para guardar.');
        return;
    }

    enviandoEvidencias = true;
    boton.disabled = true;
    try {
        if (!idInformeOrdenActual) {
            const respuestaInforme = await axios.post(
                `/api/obtenerOCrearInforme/${ordenActual.id_orden_trabajo}`,
                { id_mecanico: mecanicoActual }
            );
            if (!respuestaInforme.data.ok || !respuestaInforme.data.informe?.id_informe) {
                throw new Error(respuestaInforme.data.mensaje || 'No se pudo preparar el informe de la orden.');
            }
            idInformeOrdenActual = respuestaInforme.data.informe.id_informe;
        }

        const formData = new FormData();
        evidenciasPendientes.forEach(evidencia => {
            formData.append('evidencias', evidencia.archivo);
            formData.append('descripciones[]', [evidencia.titulo, evidencia.descripcion].filter(Boolean).join(' — '));
        });
        const respuesta = await axios.post(`/api/agregarEvidencias/${idInformeOrdenActual}`, formData);
        if (!respuesta.data.ok) throw new Error(respuesta.data.mensaje || 'No se pudieron guardar las evidencias.');

        evidenciasPendientes.forEach(evidencia => URL.revokeObjectURL(evidencia.urlPreview));
        evidenciasPendientes = [];
        await cargarInformePorOrden(ordenActual.id_orden_trabajo);
        pintarEvidenciasOT();
        mostrarToast('exito', 'Evidencias guardadas', respuesta.data.mensaje || 'Las imágenes se guardaron correctamente.');
    } catch (error) {
        mostrarToast('error', 'No se pudieron guardar', error.response?.data?.mensaje || error.message || 'Ocurrió un error al guardar las imágenes.');
    } finally {
        enviandoEvidencias = false;
        aplicarEstadoAccionesOrden(ordenActual);
    }
});

/* ==========================================
   PRODUCTOS, SERVICIOS Y CONSUMO DE LA OT
========================================== */
// Busca artículos del catálogo de la sucursal y mantiene los conceptos agregados al consumo de la orden.

// Mostrar resultados de búsqueda en el modal de gestión.
function poblarListasOT() {
    poblarListaServiciosOT();
    poblarListaProductosOT();
}

function poblarListaServiciosOT() {
    const contenedor = document.querySelector('#listaServiciosOT');
    const resultados = document.querySelector('#contenedorResultadosServiciosOT');
    const vacio = document.querySelector('#contenedorVacioServiciosOT');
    if (!contenedor || !resultados || !vacio) return;

    const busqueda = busquedaServicioOT.toLowerCase();
    contenedor.innerHTML = '';
    resultados.classList.toggle('d-none', !busqueda);
    vacio.classList.add('d-none');
    if (!busqueda) return;

    const servicios = listadoGeneralServicios.filter(servicio =>
        String(servicio.nombre || '').toLowerCase().includes(busqueda)
    );

    if (servicios.length === 0) {
        vacio.classList.remove('d-none');
        return;
    }

    servicios.forEach(servicio => {
        const clone = templateItemServicioDisponible.cloneNode(true);
        const precio = Number(servicio.precio_regular || servicio.precio_base || 0);
        const boton = clone.querySelector('.btn-agregar-servicio-lista');

        clone.querySelector('.nombre-servicio').textContent = servicio.nombre;
        clone.querySelector('.precio-servicio').textContent = `S/ ${precio.toFixed(2)}`;
        boton.dataset.id = servicio.id_servicio;
        boton.classList.remove('btn-agregar-servicio-lista');
        boton.classList.add('btn-agregar-servicio-ot');
        contenedor.appendChild(clone);
    });
}

function poblarListaProductosOT() {
    const contenedor = document.querySelector('#listaProductosOT');
    const resultados = document.querySelector('#contenedorResultadosProductosOT');
    const vacio = document.querySelector('#contenedorVacioProductosOT');
    if (!contenedor || !resultados || !vacio) return;

    const busqueda = busquedaProductoOT.toLowerCase();
    contenedor.innerHTML = '';
    resultados.classList.toggle('d-none', !busqueda);
    vacio.classList.add('d-none');
    if (!busqueda) return;

    const productos = listadoGeneralProductos.filter(producto =>
        [producto.nombre, producto.marca, producto.codigo]
            .some(valor => String(valor || '').toLowerCase().includes(busqueda))
    );

    if (productos.length === 0) {
        vacio.classList.remove('d-none');
        return;
    }

    productos.forEach(producto => {
        const clone = templateItemProductoDisponible.cloneNode(true);
        const boton = clone.querySelector('.btn-agregar-producto-lista');

        clone.querySelector('.nombre-producto').textContent = producto.nombre;
        clone.querySelector('.precio-producto').textContent =
            `S/ ${Number(producto.precio_venta || 0).toFixed(2)}`;
        boton.dataset.id = producto.id_producto;
        boton.classList.remove('btn-agregar-producto-lista');
        boton.classList.add('btn-agregar-producto-ot');
        contenedor.appendChild(clone);
    });
}

// Pintar conceptos cargados y habilitar su edición solo cuando la OT está en proceso.
function listarItemsOT() {
    const tbodyItemsConsumo = document.querySelector('#contenedorItemsConsumo');
    const contenedorTablaConsumo = document.querySelector('#contenedorTablaConsumo');
    const vacio = document.querySelector('#contenedorVacioItemsConsumo');
    if (!tbodyItemsConsumo || !contenedorTablaConsumo || !vacio) return;

    tbodyItemsConsumo.innerHTML = '';
    const hayItems = itemsOT.length > 0;
    vacio.classList.toggle('d-none', hayItems);
    contenedorTablaConsumo.classList.toggle('d-none', !hayItems);

    itemsOT.forEach((item, index) => {
        const clone = templateFilaItemCotizacion.cloneNode(true);
        clone.querySelector('.tipo-item').textContent = item.tipo || '—';
        clone.querySelector('.descripcion-item').textContent = item.descripcion || '—';
        clone.querySelector('.precio-item').textContent = `S/ ${Number(item.precio_unitario).toFixed(2)}`;
        clone.querySelector('.subtotal-item').textContent = `S/ ${Number(item.subtotal).toFixed(2)}`;

        const inputCantidad = clone.querySelector('.input-cantidad-item');
        inputCantidad.value = item.cantidad;
        inputCantidad.dataset.index = index;
        inputCantidad.classList.replace('input-cantidad-item', 'input-cantidad-ot');

        const botonRestar = clone.querySelector('.btn-restar-item');
        botonRestar.dataset.index = index;
        botonRestar.classList.replace('btn-restar-item', 'btn-restar-ot');

        const botonSumar = clone.querySelector('.btn-sumar-item');
        botonSumar.dataset.index = index;
        botonSumar.classList.replace('btn-sumar-item', 'btn-sumar-ot');

        const botonQuitar = clone.querySelector('.btn-quitar-item');
        botonQuitar.dataset.index = index;
        botonQuitar.classList.replace('btn-quitar-item', 'btn-quitar-ot');
        botonQuitar.disabled = itemsOT.length === 1;

        const soloLectura = ordenActual?.estado !== 'EN PROCESO';
        inputCantidad.disabled = soloLectura;
        botonRestar.disabled = soloLectura;
        botonSumar.disabled = soloLectura;
        botonQuitar.disabled = soloLectura || itemsOT.length === 1;

        tbodyItemsConsumo.appendChild(clone);
    });
}

function recalcularTotalesOT() {
    const total = itemsOT.reduce((suma, item) => suma + Number(item.subtotal || 0), 0);
    const tasa = Number(ordenActual?.tasa_igv ?? ordenActual?.sucursal_igv ?? 18);
    const subtotal = tasa > 0 ? total / (1 + tasa / 100) : total;
    const igv = total - subtotal;

    document.querySelector('#resumenSubtotalOT').textContent = `S/ ${subtotal.toFixed(2)}`;
    document.querySelector('#resumenIGVOT').textContent = `S/ ${igv.toFixed(2)}`;
    document.querySelector('#etiquetaIGVOT').textContent = `IGV (${tasa}%):`;
    document.querySelector('#resumenTotalConsumo').textContent = `S/ ${total.toFixed(2)}`;
}

/* ==========================================
   GUARDADO LOCAL DEL CONSUMO
========================================== */
// El consumo se conserva temporalmente en localStorage mientras se edita la OT.
// Antes de finalizarla, sincronizarConsumoConServidor envía esos cambios al backend.

function construirPayloadConsumo() {
    return construirPayloadDesdeItems(itemsOT);
}

function construirPayloadDesdeItems(items) {
    return items.map(item => ({
        id_producto: item.id_producto,
        id_servicio: item.id_servicio,
        cantidad: Number(item.cantidad),
        precio_unitario: Number(item.precio_unitario),
        subtotal: Number(item.subtotal),
        observacion: null
    }));
}

function crearClaveConsumoLocal(idOrden) {
    return `taller:ot:${idOrden}:consumo`;
}

function guardarConsumoLocal() {
    if (!ordenActual || ordenActual.estado !== 'EN PROCESO') return false;

    try {
        const registroConsumo = {
            id_orden_trabajo: Number(ordenActual.id_orden_trabajo),
            items: itemsOT,
            actualizado: new Date().toISOString()
        };

        localStorage.setItem(
            crearClaveConsumoLocal(ordenActual.id_orden_trabajo),
            JSON.stringify(registroConsumo)
        );
        return true;
    } catch (error) {
        console.error('No se pudieron guardar localmente los cambios del consumo:', error);
        return false;
    }
}

function leerConsumoLocal(idOrden) {
    try {
        const guardado = localStorage.getItem(crearClaveConsumoLocal(idOrden));
        if (!guardado) return null;

        const registroConsumo = JSON.parse(guardado);
        if (Number(registroConsumo.id_orden_trabajo) !== Number(idOrden) || !Array.isArray(registroConsumo.items)) {
            eliminarConsumoLocal(idOrden);
            return null;
        }

        return registroConsumo.items;
    } catch (error) {
        console.error('No se pudo leer el consumo guardado localmente:', error);
        eliminarConsumoLocal(idOrden);
        return null;
    }
}

function eliminarConsumoLocal(idOrden) {
    try {
        localStorage.removeItem(crearClaveConsumoLocal(idOrden));
    } catch (error) {
        console.error('No se pudo eliminar el consumo guardado localmente:', error);
    }
}

function mostrarMensajeConsumo(mensaje, clase = 'text-muted') {
    const indicador = document.querySelector('#mensajeConsumo');
    if (!indicador) return;

    if (!mensaje) {
        indicador.textContent = '';
        indicador.className = 'd-none';
        return;
    }

    indicador.textContent = mensaje;
    indicador.className = `d-block text-center mt-1 ${clase}`;
}

function guardarCambiosConsumoLocal() {
    if (!ordenActual || ordenActual.estado !== 'EN PROCESO') return;

    const payloadActual = JSON.stringify(construirPayloadConsumo());
    consumoPendienteDeSincronizar = payloadActual !== consumoServidorSerializado;

    if (!consumoPendienteDeSincronizar) {
        eliminarConsumoLocal(ordenActual.id_orden_trabajo);
        mostrarMensajeConsumo('');
        return;
    }

    if (guardarConsumoLocal()) {
        mostrarMensajeConsumo('');
    } else {
        mostrarMensajeConsumo('No se pudieron guardar los cambios', 'text-danger');
    }
}

// Enviar al servidor los cambios de consumo antes de finalizar la OT.
async function sincronizarConsumoConServidor() {
    if (!ordenActual || ordenActual.estado !== 'EN PROCESO') return false;
    if (!consumoPendienteDeSincronizar) return true;
    if (sincronizandoConsumo) return false;
    if (itemsOT.length === 0) {
        mostrarMensajeConsumo('Agrega al menos un concepto antes de finalizar', 'text-warning');
        return false;
    }

    const payload = construirPayloadConsumo();
    const serializado = JSON.stringify(payload);
    sincronizandoConsumo = true;

    try {
        const response = await axios.put(
            `/api/reemplazarDetallesOrden/${ordenActual.id_orden_trabajo}`,
            { id_sucursal: ordenActual.id_sucursal, items: payload }
        );

        if (!response.data.ok) {
            mostrarMensajeConsumo(response.data.mensaje || 'No se pudieron guardar los cambios', 'text-danger');
            return false;
        }

        consumoServidorSerializado = serializado;
        consumoPendienteDeSincronizar = false;
        eliminarConsumoLocal(ordenActual.id_orden_trabajo);
        mostrarMensajeConsumo('');
        return true;
    } catch (error) {
        const mensaje = error.response?.data?.mensaje || 'No se pudo guardar el consumo';
        mostrarMensajeConsumo(mensaje, 'text-danger');
        console.error('Error guardando el consumo:', error);
        return false;
    } finally {
        sincronizandoConsumo = false;
    }
}

/* ==========================================
   EVENTOS DE PRODUCTOS Y SERVICIOS
========================================== */

document.addEventListener('input', function (event) {
    if (event.target.matches('#inputBuscarServicioOT')) {
        busquedaServicioOT = event.target.value.trim();
        poblarListaServiciosOT();
    }

    if (event.target.matches('#inputBuscarProductoOT')) {
        busquedaProductoOT = event.target.value.trim();
        poblarListaProductosOT();
    }
});

document.addEventListener('click', function (event) {
    const botonServicio = event.target.closest('.btn-agregar-servicio-ot');
    if (botonServicio) {
        if (!ordenActual || ordenActual.estado !== 'EN PROCESO') return;

        const servicio = listadoGeneralServicios.find(item =>
            Number(item.id_servicio) === Number(botonServicio.dataset.id)
        );
        if (!servicio) return;

        const precio = Number(servicio.precio_regular || servicio.precio_base || 0);
        const existente = itemsOT.find(item =>
            Number(item.id_servicio) === Number(servicio.id_servicio)
        );

        if (existente) {
            existente.cantidad++;
            existente.subtotal = existente.precio_unitario * existente.cantidad;
        } else {
            itemsOT.push({
                id_producto: null,
                id_servicio: Number(servicio.id_servicio),
                tipo: 'SERVICIO',
                descripcion: servicio.nombre,
                cantidad: 1,
                precio_unitario: precio,
                subtotal: precio
            });
        }

        listarItemsOT();
        recalcularTotalesOT();
        guardarCambiosConsumoLocal();
        document.querySelector('#inputBuscarServicioOT').value = '';
        busquedaServicioOT = '';
        poblarListaServiciosOT();
        return;
    }

    const botonProducto = event.target.closest('.btn-agregar-producto-ot');
    if (!botonProducto) return;
    if (!ordenActual || ordenActual.estado !== 'EN PROCESO') return;

    const producto = listadoGeneralProductos.find(item =>
        Number(item.id_producto) === Number(botonProducto.dataset.id)
    );
    if (!producto) return;

    const precio = Number(producto.precio_venta || 0);
    const existente = itemsOT.find(item =>
        Number(item.id_producto) === Number(producto.id_producto)
    );

    if (existente) {
        existente.cantidad++;
        existente.subtotal = existente.precio_unitario * existente.cantidad;
    } else {
        itemsOT.push({
            id_producto: Number(producto.id_producto),
            id_servicio: null,
            tipo: 'PRODUCTO',
            descripcion: producto.nombre,
            cantidad: 1,
            precio_unitario: precio,
            subtotal: precio
        });
    }

    listarItemsOT();
    recalcularTotalesOT();
    guardarCambiosConsumoLocal();
    document.querySelector('#inputBuscarProductoOT').value = '';
    busquedaProductoOT = '';
    poblarListaProductosOT();
});

document.addEventListener('click', function (event) {
    const boton = event.target.closest('.btn-sumar-ot, .btn-restar-ot, .btn-quitar-ot');
    if (!boton || !ordenActual || ordenActual.estado !== 'EN PROCESO') return;

    const indice = Number(boton.dataset.index);
    const item = itemsOT[indice];
    if (!Number.isInteger(indice) || !item) return;

    if (boton.classList.contains('btn-quitar-ot')) {
        if (itemsOT.length <= 1) return;
        itemsOT.splice(indice, 1);
    } else if (boton.classList.contains('btn-sumar-ot')) {
        item.cantidad++;
    } else {
        item.cantidad = Math.max(1, item.cantidad - 1);
    }

    if (!boton.classList.contains('btn-quitar-ot')) {
        item.subtotal = item.precio_unitario * item.cantidad;
    }

    listarItemsOT();
    recalcularTotalesOT();
    guardarCambiosConsumoLocal();
});

document.addEventListener('change', function (event) {
    const input = event.target.closest('.input-cantidad-ot');
    if (!input || !ordenActual || ordenActual.estado !== 'EN PROCESO') return;

    const indice = Number(input.dataset.index);
    const item = itemsOT[indice];
    if (!Number.isInteger(indice) || !item) return;

    item.cantidad = Math.max(1, parseInt(input.value, 10) || 1);
    item.subtotal = item.precio_unitario * item.cantidad;
    listarItemsOT();
    recalcularTotalesOT();
    guardarCambiosConsumoLocal();
});

/* ==========================================
   GUARDAR KILOMETRAJE DE LA OT
========================================== */

document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnGuardarKilometrajeOrden');
    if (!boton || !ordenActual) return;

    if (!['PENDIENTE', 'EN PROCESO'].includes(ordenActual.estado)) return;

    const input = document.querySelector('#inputKilometrajeOrden');
    const estado = document.querySelector('#estadoKilometrajeOrden');
    const texto = input.value.trim();

    if (!/^\d+$/.test(texto)) {
        estado.textContent = 'Ingresa un kilometraje entero.';
        input.focus();
        return;
    }

    const kilometraje = Number(texto);
    if (!Number.isSafeInteger(kilometraje) || kilometraje > 4294967295) {
        estado.textContent = 'El valor debe estar entre 0 y 4294967295 km.';
        input.focus();
        return;
    }

    if (enviandoKilometrajeOrden) return;

    enviandoKilometrajeOrden = true;
    boton.disabled = true;
    input.disabled = true;
    estado.textContent = '';

    try {
        const response = await axios.put(`/api/editarOrden/${ordenActual.id_orden_trabajo}`, {
            observacion: ordenActual.observacion || null,
            fecha_atencion: ordenActual.fecha_atencion || null,
            kilometraje
        });

        if (!response.data.ok) {
            estado.textContent = response.data.mensaje || 'No se pudo guardar.';
            return;
        }

        ordenActual.kilometraje = kilometraje;
        document.querySelector('#consumoOrdenKilometraje').textContent =
            `${kilometraje.toLocaleString('es-PE')} km`;
        estado.textContent = '';
        await cargarOrdenes();
        listarOrdenesListado();
    } catch (error) {
        estado.textContent = error.response?.data?.mensaje || 'No se pudo guardar.';
        console.error('Error guardando el kilometraje:', error);
    } finally {
        enviandoKilometrajeOrden = false;
        aplicarEstadoAccionesOrden(ordenActual);
    }
});

// Ajustar botones y controles a las transiciones válidas para el estado actual de la OT.
function aplicarEstadoAccionesOrden(orden) {
    const botonIniciar = document.querySelector('#contenedorAccionesOrden [data-estado="EN PROCESO"]');
    const botonFinalizar = document.querySelector('#btnFinalizarOrden');
    const footerFinalizar = document.querySelector('#contenedorFooterConsumo');
    const listasDisponibles = document.querySelector('#contenedorListasDisponiblesOT');
    const contenedorKilometraje = document.querySelector('#contenedorKilometrajeOrden');
    const inputKilometraje = document.querySelector('#inputKilometrajeOrden');
    const botonGuardarKilometraje = document.querySelector('#btnGuardarKilometrajeOrden');
    const contenedorEvidencias = document.querySelector('#contenedorEvidencias');
    const botonSubirEvidencias = document.querySelector('#btnSubirEvidencias');
    const botonGuardarEvidencias = document.querySelector('#btnGuardarEvidencias');

    const ordenActiva = ['PENDIENTE', 'EN PROCESO'].includes(orden.estado);
    const puedeEditarConsumo = orden.estado === 'EN PROCESO';

    if (contenedorEvidencias) contenedorEvidencias.classList.toggle('d-none', !puedeEditarConsumo);
    if (botonSubirEvidencias) botonSubirEvidencias.disabled = !puedeEditarConsumo;
    if (botonGuardarEvidencias) botonGuardarEvidencias.disabled = !puedeEditarConsumo || enviandoEvidencias;

    if (botonIniciar) {
        botonIniciar.classList.toggle('d-none', orden.estado !== 'PENDIENTE');
    }

    if (listasDisponibles) {
        listasDisponibles.classList.toggle('d-none', !puedeEditarConsumo);
    }

    if (contenedorKilometraje) {
        contenedorKilometraje.classList.toggle('d-none', !ordenActiva);
    }

    if (inputKilometraje) {
        inputKilometraje.disabled = !ordenActiva || enviandoKilometrajeOrden;
    }

    if (botonGuardarKilometraje) {
        botonGuardarKilometraje.disabled = !ordenActiva || enviandoKilometrajeOrden;
    }

    if (botonFinalizar && footerFinalizar) {
        botonFinalizar.classList.toggle('d-none', !puedeEditarConsumo);
        footerFinalizar.classList.toggle('d-none', !puedeEditarConsumo);
    }
}

/* ==========================================
   CAMBIAR ESTADO DE LA OT
========================================== */

// Cambiar estado de la orden usando las transiciones permitidas por el backend.
// Al finalizarla, este flujo recupera el ticket y abre su vista para impresión o descarga.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.cambiar-estado-orden');
    if (!boton || !ordenActual) return;

    const nuevoEstado = boton.dataset.estado;
    const transicionesPermitidas = {
        'PENDIENTE': ['EN PROCESO'],
        'EN PROCESO': ['FINALIZADA']
    };
    const estadosPermitidos = transicionesPermitidas[ordenActual.estado] || [];

    if (!estadosPermitidos.includes(nuevoEstado)) {
        console.error(`Transición no permitida: ${ordenActual.estado} → ${nuevoEstado}`);
        return;
    }

    const confirmar = await confirmarAccionModal({
        titulo: nuevoEstado === 'FINALIZADA' ? 'Finalizar orden' : 'Iniciar orden',
        mensaje: nuevoEstado === 'FINALIZADA'
            ? '¿Deseas finalizar esta orden?'
            : '¿Deseas iniciar esta orden?',
        textoConfirmar: nuevoEstado === 'FINALIZADA' ? 'Finalizar' : 'Iniciar'
    });
    if (!confirmar) return;

    boton.disabled = true;

    if (nuevoEstado === 'FINALIZADA') {
        const consumoGuardado = await sincronizarConsumoConServidor();
        if (!consumoGuardado) {
            boton.disabled = false;
            mostrarToast('error', 'Consumo pendiente', 'No se pudo guardar el consumo. Revisa el indicador antes de finalizar la orden.');
            return;
        }
    }

    try {
        const idOrden = ordenActual.id_orden_trabajo;
        const response = await axios.patch(`/api/cambiarEstadoOrden/${idOrden}`, {
            estado: nuevoEstado
        });

        if (!response.data.ok) {
            const mensaje = response.data.mensaje || 'No se pudo actualizar el estado';
            console.error(mensaje);
            mostrarToast('error', 'No se pudo actualizar la orden', mensaje);
            return;
        }

        await cargarOrdenes();
        listarOrdenesListado();
        await cargarDetalleOrden(idOrden);

        if (nuevoEstado === 'FINALIZADA') {
            await cerrarModalOrdenAntesDeMostrarTicket();
            await mostrarTicketTrasFinalizar(idOrden);
        }
    } catch (error) {
        console.error('Error cambiando el estado de la orden:', error);
        mostrarToast('error', 'No se pudo actualizar la orden', error.response?.data?.mensaje || 'Ocurrió un error al cambiar su estado.');
    } finally {
        boton.disabled = false;
    }
});

// Cerrar el detalle de la OT antes de abrir el visor del ticket.
function cerrarModalOrdenAntesDeMostrarTicket() {
    const modal = document.querySelector('#modalGestionOrdenes');
    if (!modal?.classList.contains('show')) return Promise.resolve();

    return new Promise(resolve => {
        modal.addEventListener('hidden.bs.modal', resolve, { once: true });
        bootstrap.Modal.getOrCreateInstance(modal).hide();
    });
}

// Obtener el comprobante de ticket que corresponde a una OT finalizada.
async function obtenerTicketOT(idOrden) {
    const response = await axios.post(`/api/emitirTicketOT/${idOrden}`);
    const ticket = response.data?.ticket;

    if (!response.data?.ok || !ticket?.id_comprobante) {
        throw new Error(response.data?.mensaje || 'No se pudo preparar el ticket.');
    }

    return ticket;
}

// Habilitar los filtros del ticket según los conceptos de la OT finalizada.
function prepararFiltrosTicketFinalizacion(ticket) {
    const items = Array.isArray(ticket.items) ? ticket.items : itemsOT;
    const disponibles = {
        general: true,
        servicios: items.some(item => String(item.tipo || '').toUpperCase() === 'SERVICIO' || item.id_servicio != null || /^servicio:/i.test(String(item.descripcion || ''))),
        productos: items.some(item => String(item.tipo || '').toUpperCase() === 'PRODUCTO' || item.id_producto != null || /^producto:/i.test(String(item.descripcion || '')))
    };
    const contenedor = document.querySelector('#contenedorFiltrosTicketFinalizacion');
    contenedor?.classList.remove('d-none');

    document.querySelectorAll('.filtro-ticket-finalizacion').forEach(boton => {
        boton.dataset.disponible = String(Boolean(disponibles[boton.dataset.tipo]));
        boton.disabled = !disponibles[boton.dataset.tipo];
        const activo = boton.dataset.tipo === 'general';
        boton.classList.toggle('active', activo);
        boton.setAttribute('aria-pressed', String(activo));
    });
}

// Abrir el ticket PDF al finalizar; el historial permite reintentarlo si falla.
async function mostrarTicketTrasFinalizar(idOrden) {
    try {
        const ticket = await obtenerTicketOT(idOrden);
        prepararFiltrosTicketFinalizacion(ticket);
        await mostrarPDFTicketOT(ticket.id_comprobante, 'general', true);
    } catch (error) {
        console.error('Error preparando el ticket de la OT finalizada:', error);
        mostrarToast(
            'advertencia',
            'Orden finalizada',
            (error.response?.data?.mensaje || error.message || 'No se pudo preparar el ticket.') + ' Puedes reintentarlo desde el historial.'
        );
    }
}

// El historial es de solo lectura: presenta el consumo, las evidencias y el ticket de una OT cerrada.
// Mostrar detalle, evidencias y ticket de una orden finalizada.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.btn-ver-historial');
    if (!boton || !boton.dataset.id) return;

    boton.disabled = true;
    try {
        const response = await axios.get(`/api/buscarOrdenConDetalle/${boton.dataset.id}`);
        const orden = response.data.orden;
        if (!response.data.ok || !orden) throw new Error(response.data.mensaje || 'No se pudo cargar la orden.');

        ordenHistorialActual = orden;
        detallesTicketHistorial = orden.detalles || [];
        tipoTicketHistorialActual = 'general';
        const modal = document.querySelector('#modalVerHistorial');
        modal.dataset.idOrden = orden.id_orden_trabajo;
        document.querySelectorAll('.filtro-ticket-historial').forEach(filtro => {
            const activo = filtro.dataset.filtroTicket === 'general';
            filtro.classList.toggle('active', activo);
            filtro.setAttribute('aria-pressed', String(activo));
        });

        document.querySelector('#verHistorialCodigo').textContent = `OT-${String(orden.id_orden_trabajo).padStart(4, '0')}`;
        document.querySelector('#verHistorialFecha').textContent = formatearFechaDashboard(orden.fecha_atencion);
        document.querySelector('#verHistorialCliente').textContent = [orden.cliente_nombres, orden.cliente_apellidos].filter(Boolean).join(' ') || '—';
        document.querySelector('#verHistorialVehiculo').textContent = [orden.placa, [orden.marca, orden.modelo].filter(Boolean).join(' ')].filter(Boolean).join(' · ') || '—';
        document.querySelector('#verHistorialDescripcion').textContent = orden.observacion || '—';
        renderDetallesTicketHistorial();
        await cargarEvidenciasHistorial(orden.id_orden_trabajo);
        bootstrap.Modal.getOrCreateInstance(modal).show();
    } catch (error) {
        mostrarToast('error', 'No se pudo abrir la orden', error.response?.data?.mensaje || error.message || 'Ocurrió un error al cargarla.');
    } finally {
        boton.disabled = false;
    }
});

// Cambiar el filtro de conceptos del detalle histórico.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('.filtro-ticket-historial');
    if (!boton) return;
    tipoTicketHistorialActual = boton.dataset.filtroTicket || 'general';
    document.querySelectorAll('.filtro-ticket-historial').forEach(filtro => {
        const activo = filtro === boton;
        filtro.classList.toggle('active', activo);
        filtro.setAttribute('aria-pressed', String(activo));
    });
    renderDetallesTicketHistorial();
});

// Renderizar el consumo filtrado y sus importes.
function renderDetallesTicketHistorial() {
    const contenedor = document.querySelector('#contenedorVerHistorialConsumo');
    const plantilla = document.querySelector('#templateFilaConsumoHistorial');
    const botonImprimir = document.querySelector('#btnImprimirTicketHistorial');
    if (!contenedor || !plantilla) return;

    const items = detallesTicketHistorial.filter(item => {
        if (tipoTicketHistorialActual === 'general') return true;
        const esProducto = String(item.tipo || '').toUpperCase() === 'PRODUCTO' || item.id_producto != null;
        return tipoTicketHistorialActual === 'productos' ? esProducto : !esProducto;
    });
    contenedor.innerHTML = '';
    items.forEach(item => {
        const cantidad = Number(item.cantidad || 0);
        const precio = Number(item.precio_unitario || 0);
        const subtotal = Number(item.subtotal ?? precio * cantidad);
        const fila = plantilla.content.cloneNode(true);
        fila.querySelector('.nombre-consumo').textContent = item.descripcion || '—';
        fila.querySelector('.cantidad-consumo').textContent = String(cantidad);
        fila.querySelector('.precio-consumo').textContent = `S/ ${precio.toFixed(2)}`;
        fila.querySelector('.subtotal-consumo').textContent = `S/ ${subtotal.toFixed(2)}`;
        contenedor.appendChild(fila);
    });
    if (!items.length) {
        const fila = document.createElement('tr');
        const celda = document.createElement('td');
        celda.colSpan = 4;
        celda.className = 'text-center text-muted py-3';
        celda.textContent = 'No hay conceptos de este tipo en la orden.';
        fila.appendChild(celda);
        contenedor.appendChild(fila);
    }

    const total = items.reduce((suma, item) => suma + Number(item.subtotal ?? Number(item.precio_unitario || 0) * Number(item.cantidad || 0)), 0);
    const tasa = Number(ordenHistorialActual?.tasa_igv ?? ordenHistorialActual?.sucursal_igv ?? 18);
    const subtotal = tasa > 0 ? total / (1 + tasa / 100) : total;
    document.querySelector('#verHistorialSubtotalConsumo').textContent = `S/ ${subtotal.toFixed(2)}`;
    document.querySelector('#verHistorialIgvConsumo').textContent = `S/ ${(total - subtotal).toFixed(2)}`;
    document.querySelector('#verHistorialTotalConsumo').textContent = `S/ ${total.toFixed(2)}`;
    document.querySelector('#etiquetaIGVHistorial').textContent = `IGV (${tasa}%):`;
    if (botonImprimir) botonImprimir.disabled = items.length === 0;
}

// Cargar evidencias históricas en modo de solo lectura.
async function cargarEvidenciasHistorial(idOrden) {
    const contenedor = document.querySelector('#contenedorEvidenciasHistorial');
    const album = document.querySelector('#albumEvidenciasHistorial');
    album.innerHTML = '';
    contenedor.classList.add('d-none');
    try {
        const response = await axios.get(`/api/buscarInformePorOrden/${idOrden}`);
        const evidencias = response.data.informe?.evidencias || [];
        const plantilla = document.querySelector('#templateEvidenciaGuardada').content;
        evidencias.forEach(evidencia => {
            const clone = plantilla.cloneNode(true);
            clone.querySelector('.evidencia-card-img').src = evidencia.url_archivo || '';
            clone.querySelector('.evidencia-card-desc').textContent = evidencia.descripcion || '';
            clone.querySelector('.evidencia-card-fecha').textContent = evidencia.fecha_registro ? formatearFechaDashboard(evidencia.fecha_registro) : '';
            clone.querySelector('.evidencia-card-quitar')?.remove();
            album.appendChild(clone);
        });
        contenedor.classList.toggle('d-none', evidencias.length === 0);
    } catch (error) {
        if (error.response?.status !== 404) console.error('Error cargando evidencias del historial:', error);
    }
}

// Formatear importes de la vista visual de boleta o factura.
function formatearMontoComprobanteVisual(valor) {
    const importe = Number(valor);
    return `S/ ${(Number.isFinite(importe) ? importe : 0).toFixed(2)}`;
}

// Esta boleta/factura es una vista visual referencial; no emite ni guarda un comprobante tributario.
// Pintar la muestra referencial sin emitir ni guardar un comprobante.
function renderVistaPreviaComprobanteVisual() {
    const orden = ordenHistorialActual;
    if (!orden) return;

    const esFactura = tipoComprobanteVisualActual === 'FACTURA';
    const nombreCliente = [orden.cliente_nombres, orden.cliente_apellidos].filter(Boolean).join(' ').trim() || '—';
    const items = Array.isArray(orden.detalles) ? orden.detalles : [];
    const totalItems = items.reduce((suma, item) => {
        const cantidad = Number(item.cantidad || 0);
        const precio = Number(item.precio_unitario || 0);
        const subtotal = Number(item.subtotal ?? cantidad * precio);
        return suma + (Number.isFinite(subtotal) ? subtotal : 0);
    }, 0);
    const total = Number(orden.total ?? orden.monto_total ?? totalItems);
    const tasaConfigurada = Number(orden.tasa_igv ?? orden.sucursal_igv ?? sucursalActual?.igv ?? 18);
    const tasa = Number.isFinite(tasaConfigurada) && tasaConfigurada >= 0 ? tasaConfigurada : 18;
    const totalValido = Number.isFinite(total) ? total : totalItems;
    const subtotal = tasa > 0 ? totalValido / (1 + tasa / 100) : totalValido;
    const igv = totalValido - subtotal;
    const tipoDocumento = String(orden.tipo_documento || '').trim().toUpperCase();
    const documentoRegistrado = String(orden.documento || '').trim();
    const rucRegistradoValido = tipoDocumento === 'RUC' && /^\d{11}$/.test(documentoRegistrado);
    const inputRuc = document.querySelector('#inputRucFacturaVisual');
    const rucIngresado = String(inputRuc?.value || '').trim();
    const rucValido = rucRegistradoValido || /^\d{11}$/.test(rucIngresado);
    const rucFactura = rucRegistradoValido ? documentoRegistrado : rucIngresado;
    const campoRuc = document.querySelector('#campoRucFacturaVisual');
    const avisoRuc = document.querySelector('#avisoRucFacturaVisual');
    const sucursalCoincide = !orden.id_sucursal || Number(orden.id_sucursal) === Number(sucursalActual?.id_sucursal);
    const rucEmisor = orden.sucursal_ruc || orden.ruc_sucursal || (sucursalCoincide ? sucursalActual?.ruc : null);
    const direccionEmisor = orden.sucursal_direccion || orden.direccion_sucursal || (sucursalCoincide ? sucursalActual?.direccion : null);

    document.querySelector('#previewEmisorComprobante').textContent = orden.sucursal_nombre || (sucursalCoincide ? sucursalActual?.nombre : null) || 'Taller';
    document.querySelector('#previewRucEmisor').textContent = rucEmisor || 'No disponible en esta vista';
    document.querySelector('#previewDireccionEmisor').textContent = direccionEmisor || '';
    document.querySelector('#previewTipoComprobante').textContent = esFactura ? 'FACTURA' : 'BOLETA DE VENTA';
    document.querySelector('#previewSerieNumero').textContent = `${esFactura ? 'F001' : 'B001'}-00000000`;
    document.querySelector('#previewClienteComprobante').textContent = nombreCliente;
    document.querySelector('#previewEtiquetaDocumento').textContent = esFactura ? 'RUC:' : `${orden.tipo_documento || 'Documento'}:`;
    document.querySelector('#previewDocumentoComprobante').textContent = esFactura
        ? (rucValido ? rucFactura : 'Ingrese un RUC válido')
        : (documentoRegistrado || '—');
    document.querySelector('#previewFechaComprobante').textContent = formatearFechaDashboard(obtenerFechaActualISO());
    document.querySelector('#previewOrdenComprobante').textContent = `OT-${String(orden.id_orden_trabajo || '').padStart(4, '0')}`;
    document.querySelector('#previewVehiculoComprobante').textContent = [
        orden.placa,
        [orden.marca, orden.modelo].filter(Boolean).join(' ')
    ].filter(Boolean).join(' · ') || '—';

    campoRuc?.classList.toggle('d-none', !esFactura || rucRegistradoValido);
    if (inputRuc) {
        inputRuc.required = esFactura && !rucRegistradoValido;
        inputRuc.disabled = rucRegistradoValido;
        inputRuc.setAttribute('aria-invalid', String(esFactura && !rucValido));
    }
    avisoRuc?.classList.toggle('d-none', !esFactura || rucValido);

    const contenedorItems = document.querySelector('#contenedorItemsComprobanteVisual');
    contenedorItems.replaceChildren();
    items.forEach(item => {
        const cantidad = Number(item.cantidad || 0);
        const precio = Number(item.precio_unitario || 0);
        const importe = Number(item.subtotal ?? cantidad * precio);
        const fila = document.createElement('tr');
        [cantidad, item.descripcion || item.observacion || 'Concepto de OT', formatearMontoComprobanteVisual(precio), formatearMontoComprobanteVisual(importe)].forEach((valor, indice) => {
            const celda = document.createElement('td');
            celda.textContent = String(valor);
            if (indice > 1) celda.classList.add('text-end');
            fila.appendChild(celda);
        });
        contenedorItems.appendChild(fila);
    });
    if (!items.length) {
        const fila = document.createElement('tr');
        const celda = document.createElement('td');
        celda.colSpan = 4;
        celda.textContent = 'La orden no tiene conceptos registrados.';
        fila.appendChild(celda);
        contenedorItems.appendChild(fila);
    }

    document.querySelector('#previewSubtotalComprobante').textContent = formatearMontoComprobanteVisual(subtotal);
    document.querySelector('#previewIgvComprobante').textContent = formatearMontoComprobanteVisual(igv);
    document.querySelector('#previewTotalComprobante').textContent = formatearMontoComprobanteVisual(totalValido);
    document.querySelectorAll('.btn-tipo-comprobante-visual').forEach(boton => {
        const seleccionado = boton.dataset.tipoComprobanteVisual === tipoComprobanteVisualActual;
        boton.classList.toggle('active', seleccionado);
        boton.setAttribute('aria-pressed', String(seleccionado));
    });
}

// Cambiar el tipo de documento mostrado en la muestra visual.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('.btn-tipo-comprobante-visual');
    if (!boton) return;
    tipoComprobanteVisualActual = boton.dataset.tipoComprobanteVisual || 'BOLETA';
    renderVistaPreviaComprobanteVisual();
});

// Actualizar la muestra cuando se ingresa el RUC para una factura.
document.addEventListener('input', function (event) {
    const input = event.target.closest('#inputRucFacturaVisual');
    if (!input) return;
    input.value = input.value.replace(/\D/g, '').slice(0, 11);
    renderVistaPreviaComprobanteVisual();
});

// Cargar los datos de la OT finalizada y abrir su ejemplo visual.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.btn-vista-comprobante-historial');
    if (!boton || !boton.dataset.id || boton.disabled) return;

    boton.disabled = true;
    try {
        const response = await axios.get(`/api/buscarOrdenConDetalle/${boton.dataset.id}`);
        const orden = response.data?.orden;
        if (!response.data?.ok || !orden) {
            throw new Error(response.data?.mensaje || 'No se encontraron los datos de la orden.');
        }

        ordenHistorialActual = orden;
        tipoComprobanteVisualActual = 'BOLETA';
        const inputRuc = document.querySelector('#inputRucFacturaVisual');
        if (inputRuc) {
            inputRuc.value = '';
            inputRuc.disabled = false;
        }
        renderVistaPreviaComprobanteVisual();
        bootstrap.Modal.getOrCreateInstance(document.querySelector('#modalVistaPreviaComprobante')).show();
    } catch (error) {
        console.error('Error cargando los datos del ejemplo visual:', error);
        mostrarToast('error', 'No se pudo abrir el ejemplo', error.response?.data?.mensaje || error.message || 'Ocurrió un error al cargar la orden.');
    } finally {
        boton.disabled = false;
    }
});

// Emitir el ticket y abrir el PDF para vista previa, impresión o descarga.
document.addEventListener('click', async function (event) {
    const botonDescargar = event.target.closest('#btnDescargarTicketPDF');
    if (botonDescargar) {
        if (!ticketPDFActualURL || botonDescargar.disabled) return;
        const enlace = document.createElement('a');
        enlace.href = ticketPDFActualURL;
        enlace.download = ticketPDFActualNombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        return;
    }

    const boton = event.target.closest('#btnImprimirTicketHistorial');
    if (!boton || boton.disabled || ticketPDFCargando) return;
    const idOrden = document.querySelector('#modalVerHistorial')?.dataset.idOrden;
    if (!idOrden) return;
    ticketPDFCargando = true;
    boton.disabled = true;
    try {
        const ticket = await obtenerTicketOT(idOrden);
        prepararFiltrosTicketFinalizacion(ticket);
        await mostrarPDFTicketOT(ticket.id_comprobante, tipoTicketHistorialActual, true, ticketPDFActualFormato);
    } catch (error) {
        mostrarToast('error', 'No se pudo abrir el ticket', error.response?.data?.mensaje || error.message || 'Ocurrió un error al generar el PDF.');
    } finally {
        ticketPDFCargando = false;
        renderDetallesTicketHistorial();
    }
});

// Cambiar el formato del PDF manteniendo el filtro activo.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.filtro-formato-ticket');
    if (!boton || boton.disabled || !ticketPDFActualComprobante || ticketPDFCargando) return;
    const formato = boton.dataset.formato || '80mm';
    if (formato === ticketPDFActualFormato) return;
    ticketPDFCargando = true;
    try {
        await mostrarPDFTicketOT(ticketPDFActualComprobante, ticketPDFActualTipo, true, formato);
    } catch (error) {
        mostrarToast('error', 'No se pudo cambiar el formato', error.response?.data?.mensaje || error.message || 'Inténtalo nuevamente.');
    } finally {
        ticketPDFCargando = false;
    }
});

// Actualizar el tipo de conceptos del PDF desde el modal del ticket.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.filtro-ticket-finalizacion');
    if (!boton || boton.disabled || !ticketPDFActualComprobante || ticketPDFCargando) return;
    const tipo = boton.dataset.tipo || 'general';
    if (tipo === ticketPDFActualTipo) return;

    ticketPDFCargando = true;
    document.querySelectorAll('.filtro-ticket-finalizacion').forEach(filtro => {
        filtro.disabled = true;
    });
    try {
        await mostrarPDFTicketOT(ticketPDFActualComprobante, tipo, true, ticketPDFActualFormato);
    } catch (error) {
        mostrarToast('error', 'No se pudo cambiar el contenido', error.response?.data?.mensaje || error.message || 'Inténtalo nuevamente.');
    } finally {
        ticketPDFCargando = false;
        document.querySelectorAll('.filtro-ticket-finalizacion').forEach(filtro => {
            filtro.disabled = filtro.dataset.disponible !== 'true';
        });
    }
});

async function mostrarPDFTicketOT(idComprobante, tipo = 'general', mostrarFiltrosFinalizacion = false, formato = ticketPDFActualFormato) {
    const modal = document.querySelector('#modalTicketPDF');
    const visor = document.querySelector('#iframeTicketPDF');
    const botonDescargar = document.querySelector('#btnDescargarTicketPDF');
    const selectorFormato = document.querySelector('#contenedorFormatoTicket');
    const filtrosFinalizacion = document.querySelector('#contenedorFiltrosTicketFinalizacion');

    if (!modal || !visor || !botonDescargar) throw new Error('No se encontró el visor del ticket PDF.');
    const response = await axios.get(`/api/descargarTicketPDFOT/${idComprobante}`, {
        params: { tipo, formato },
        responseType: 'blob'
    });
    const archivo = new Blob([response.data], { type: 'application/pdf' });
    const urlArchivo = URL.createObjectURL(archivo);
    const disposicion = response.headers?.['content-disposition'] || '';
    const coincidencia = /filename="?([^";]+)"?/i.exec(disposicion);

    if (ticketPDFActualURL) URL.revokeObjectURL(ticketPDFActualURL);
    ticketPDFActualURL = urlArchivo;
    ticketPDFActualComprobante = idComprobante;
    ticketPDFActualTipo = tipo;
    ticketPDFActualFormato = formato;
    ticketPDFActualNombre = coincidencia?.[1] || `ticket-ot-${idComprobante}-${tipo}-${formato}.pdf`;
    visor.src = urlArchivo;
    botonDescargar.disabled = false;
    selectorFormato?.classList.remove('d-none');
    filtrosFinalizacion?.classList.toggle('d-none', !mostrarFiltrosFinalizacion);
    document.querySelectorAll('.filtro-formato-ticket').forEach(filtro => {
        const activo = filtro.dataset.formato === formato;
        filtro.classList.toggle('active', activo);
        filtro.setAttribute('aria-pressed', String(activo));
    });
    if (mostrarFiltrosFinalizacion) {
        document.querySelectorAll('.filtro-ticket-finalizacion').forEach(filtro => {
            const activo = filtro.dataset.tipo === tipo;
            filtro.classList.toggle('active', activo);
            filtro.setAttribute('aria-pressed', String(activo));
        });
    }
    bootstrap.Modal.getOrCreateInstance(modal).show();
}

document.querySelector('#modalTicketPDF').addEventListener('hidden.bs.modal', function () {
    if (ticketPDFActualURL) URL.revokeObjectURL(ticketPDFActualURL);
    ticketPDFActualURL = null;
    ticketPDFActualComprobante = null;
    ticketPDFActualTipo = 'general';
    ticketPDFActualFormato = '80mm';
    document.querySelector('#iframeTicketPDF').src = 'about:blank';
    document.querySelector('#btnDescargarTicketPDF').disabled = true;
});

// MÓDULO DE MI AVANCE
// Resume el volumen y estado de las órdenes asignadas; no modifica las órdenes.
/* ==========================================
   CARGAR Y MOSTRAR MI AVANCE
========================================== */

btnMenuAvance.addEventListener('click', async function (event) {
    event.preventDefault();
    contenedorReactivo.innerHTML = '';
    const clone = templateContenedorAvance.cloneNode(true);
    fragmento.appendChild(clone);
    contenedorReactivo.appendChild(fragmento);

    await cargarOrdenes();
    actualizarVistaMiAvance();
    cerrarMenuEnMovil();
});

/* ==========================================
   CALCULAR INDICADORES DE ÓRDENES
========================================== */

function actualizarVistaMiAvance() {
    const ordenes = listadoGeneralOrdenes;
    const pendientes = ordenes.filter(orden =>
        String(orden.estado || '').toUpperCase() === 'PENDIENTE'
    );
    const enProceso = ordenes.filter(orden =>
        String(orden.estado || '').toUpperCase() === 'EN PROCESO'
    );
    const finalizadas = ordenes.filter(orden =>
        String(orden.estado || '').toUpperCase() === 'FINALIZADA'
    );

    document.querySelector('#avanceVehiculosHoy').textContent = '—';
    document.querySelector('#avanceOrdenesPendientes').textContent = pendientes.length;
    document.querySelector('#avanceOrdenesProceso').textContent = enProceso.length;
    document.querySelector('#avanceOrdenesFinalizadas').textContent = finalizadas.length;
    document.querySelector('#avanceTotalFinalizadas').textContent = finalizadas.length;
    document.querySelector('#avanceTotalOrdenes').textContent = ordenes.length;

    const totalFinalizadasEnCentimos = finalizadas.reduce((total, orden) => {
        const importe = Number(orden.total || 0);
        return total + (Number.isFinite(importe) ? Math.round(importe * 100) : 0);
    }, 0);
    document.querySelector('#avanceMontoFinalizadas').textContent =
        `S/ ${(totalFinalizadasEnCentimos / 100).toFixed(2)}`;

    const porcentaje = ordenes.length
        ? Math.round((finalizadas.length / ordenes.length) * 100)
        : 0;

    document.querySelector('#avancePorcentaje').textContent = `${porcentaje}%`;

    const barra = document.querySelector('#barraAvanceOrdenes');
    barra.setAttribute('aria-valuenow', String(porcentaje));
    barra.querySelector('.progress-bar').style.width = `${porcentaje}%`;

    listarActividadReciente(ordenes);
}

/* ==========================================
   LISTAR ACTIVIDAD RECIENTE
========================================== */

function listarActividadReciente(ordenes) {
    const tbodyActividadAvance = document.querySelector('#tablaActividadAvance');
    const mensajeVacio = document.querySelector('#vacioActividadAvance');

    tbodyActividadAvance.innerHTML = '';

    const recientes = [...ordenes]
        .sort((a, b) => Number(b.id_orden_trabajo || 0) - Number(a.id_orden_trabajo || 0))
        .slice(0, 10);

    document.querySelector('#contadorActividadAvance').textContent = recientes.length;
    mensajeVacio.classList.toggle('d-none', recientes.length > 0);

    if (recientes.length === 0) return;

    const filas = document.createDocumentFragment();

    recientes.forEach(orden => {
        const fila = document.createElement('tr');
        const valores = [
            `OT-${String(orden.id_orden_trabajo).padStart(4, '0')}`,
            formatearFechaDashboard(orden.fecha_atencion),
            [orden.placa, [orden.marca, orden.modelo].filter(Boolean).join(' ')]
                .filter(Boolean).join(' · ') || '—',
            [orden.cliente_nombres, orden.cliente_apellidos]
                .filter(Boolean).join(' ') || '—',
            orden.observacion || '—'
        ];

        valores.forEach(valor => {
            const celda = document.createElement('td');
            celda.textContent = valor;
            fila.appendChild(celda);
        });

        const celdaEstado = document.createElement('td');
        celdaEstado.className = 'text-center';

        const badge = document.createElement('span');
        badge.className = `badge badge-estado ${obtenerClaseEstado(orden.estado)}`;
        badge.textContent = orden.estado || 'Sin definir';

        celdaEstado.appendChild(badge);
        fila.appendChild(celdaEstado);
        filas.appendChild(fila);
    });

    tbodyActividadAvance.appendChild(filas);
}

// MÓDULO DE AGENDA
// Inserta la plantilla de agenda; las operaciones concretas de citas están en el módulo siguiente.
btnMenuAgenda.addEventListener('click', function (event) {
    event.preventDefault();
    contenedorReactivo.innerHTML = '';
    const clone = templateContenedorAgenda.cloneNode(true);
    fragmento.appendChild(clone);
    contenedorReactivo.appendChild(fragmento);
    cerrarMenuEnMovil();
});

// MÓDULO DE CITAS
// Permite listar, buscar, registrar y administrar citas; una cita pendiente puede convertirse en OT.
btnMenuCitas.addEventListener('click', async function (event) {
    event.preventDefault();
    contenedorReactivo.innerHTML = '';
    const clone = templateContenedorCitas.cloneNode(true);
    fragmento.appendChild(clone);
    contenedorReactivo.appendChild(fragmento);
    sincronizarSelectorPorPagina('citas', porPaginaCitasListado);
    busquedaCitasListadoActual = '';
    paginaCitasListado = 1;
    document.querySelector('#inputBuscarCita').value = '';
    await cargarCitas();
    inicializarEventosCitas();
    listarCitas();
    cerrarMenuEnMovil();
});

/* ==========================================
   LISTAR Y FILTRAR CITAS
========================================== */

// Construir una fila de cita y configurar sus acciones según el estado y la OT asociada.
function crearFilaCitaListado(cita) {
    const fila = templateFilaCita.cloneNode(true);
    const elemento = fila.querySelector('tr');
    const cliente = [cita.cliente_nombres, cita.cliente_apellidos].filter(Boolean).join(' ');
    const vehiculo = [cita.placa, [cita.marca, cita.modelo].filter(Boolean).join(' ')]
        .filter(Boolean).join(' · ');
    const estado = fila.querySelector('.estado-cita');
    const tieneOrden = Number(cita.tiene_ot) === 1 ||
        listadoGeneralOrdenes.some(orden => Number(orden.id_cita) === Number(cita.id_cita));

    fila.querySelector('.id-cita').textContent = `CIT-${String(cita.id_cita).padStart(4, '0')}`;
    fila.querySelector('.cliente-cita').textContent = cliente || '—';
    fila.querySelector('.telefono-cita').textContent = cita.cliente_telefono || '—';
    fila.querySelector('.vehiculo-cita').textContent = vehiculo || '—';
    fila.querySelector('.fecha-cita').textContent = formatearFechaDashboard(cita.fecha_cita);
    fila.querySelector('.hora-cita').textContent = String(cita.hora_cita || '—').slice(0, 5);
    estado.classList.add(obtenerClaseEstado(cita.estado));
    estado.textContent = cita.estado || 'Sin definir';

    elemento.dataset.idCita = cita.id_cita;
    fila.querySelectorAll('.acciones-cita button').forEach(boton => {
        boton.dataset.id = cita.id_cita;
    });

    fila.querySelector('.btn-tomar-cita').classList.toggle(
        'd-none', String(cita.estado).toUpperCase() !== 'PENDIENTE' || tieneOrden
    );
    fila.querySelector('.btn-cancelar-cita').classList.toggle(
        'd-none', !['PENDIENTE', 'CONFIRMADA'].includes(String(cita.estado).toUpperCase()) || tieneOrden
    );
    fila.querySelector('.btn-eliminar-cita').classList.toggle(
        'd-none', String(cita.estado).toUpperCase() === 'ATENDIDA' || tieneOrden
    );

    return fila;
}

function listarCitas() {
    const tbodyCitas = document.querySelector('#contenedorTablaCitas');
    if (!tbodyCitas) return;

    const textoBusqueda = busquedaCitasListadoActual.trim().toLowerCase();
    const citasFiltradas = listadoGeneralCitas.filter(cita => {
        const datosCita = [
            cita.cliente_nombres,
            cita.cliente_apellidos,
            cita.cliente_telefono,
            cita.placa
        ].join(' ').toLowerCase();

        return datosCita.includes(textoBusqueda);
    });
    const paginacion = renderizarListadoPaginado(
        citasFiltradas,
        paginaCitasListado,
        porPaginaCitasListado,
        tbodyCitas,
        crearFilaCitaListado
    );
    paginaCitasListado = paginacion.pagina;

    document.querySelector('#contadorCitas').textContent = paginacion.totalRegistros;
    actualizarPaginacionListado(paginacion, {
        info: document.querySelector('#infoRangoCitas'),
        pagina: document.querySelector('#btnCitasPaginaNumero'),
        salto: document.querySelector('.input-ir-pagina-listado[data-vista="citas"]'),
        anterior: document.querySelector('#btnCitasPaginaAnterior'),
        siguiente: document.querySelector('#btnCitasPaginaSiguiente')
    });

    if (paginacion.totalRegistros === 0) {
        const filaVacia = document.createElement('tr');
        filaVacia.innerHTML = '<td colspan="8" class="text-center py-4">No se encontraron citas.</td>';
        tbodyCitas.appendChild(filaVacia);
    }
}

function inicializarEventosCitas() {
    const inputBuscar = document.querySelector('#inputBuscarCita');
    const selectorPorPagina = document.querySelector('[data-vista="citas"]');
    const botonNuevaCita = document.querySelector('#btnNuevaCita');

    inputBuscar?.addEventListener('input', function () {
        busquedaCitasListadoActual = this.value;
        paginaCitasListado = 1;
        listarCitas();
    });

    botonNuevaCita?.addEventListener('click', abrirFormularioNuevaCita);
    document.querySelector('#btnRegistrarCita')?.addEventListener('click', registrarCita);
    prepararBuscadorSelect(
        document.querySelector('#inputBuscarPersonaCita'),
        document.querySelector('#selectPersonaCita')
    );
    prepararBuscadorSelect(
        document.querySelector('#inputBuscarVehiculoCita'),
        document.querySelector('#selectVehiculoCita')
    );
    document.querySelector('#selectPersonaCita')?.addEventListener('change', async function () {
        await cargarVehiculosParaCita(this.value);
    });

    enlazarBotonesPaginacion(
        document.querySelector('#btnCitasPaginaAnterior'),
        document.querySelector('#btnCitasPaginaSiguiente'),
        () => paginaCitasListado,
        pagina => { paginaCitasListado = pagina; },
        listarCitas
    );

    selectorPorPagina?.addEventListener('change', function () {
        porPaginaCitasListado = Number(this.value) || 10;
        guardarPreferenciaPaginacion('citas', porPaginaCitasListado);
        paginaCitasListado = 1;
        listarCitas();
    });
}

// Buscador reutilizable para los selectores de cliente y vehículo del formulario de cita.
// Filtra las opciones y mantiene sincronizados el texto escrito y la selección válida.
// Preparar un campo reutilizable para filtrar las opciones de un select.
function prepararBuscadorSelect(input, selector) {
    if (!input || !selector || input.dataset.buscadorPreparado === 'true') return;
    const contenedor = input.closest('.input-style');
    if (!contenedor) return;

    const esVehiculo = selector.id === 'selectVehiculoCita';
    const idResultados = esVehiculo ? 'resultadosVehiculoCita' : 'resultadosPersonaCita';
    let resultados = contenedor.querySelector('.buscador-cita-resultados');
    let mensaje = contenedor.querySelector('.buscador-cita-mensaje');
    let cerrarResultadosAlEnfocar = false;

    if (!resultados) {
        resultados = document.createElement('div');
        resultados.id = idResultados;
        resultados.className = 'buscador-cita-resultados d-none';
        resultados.setAttribute('role', 'listbox');
        input.insertAdjacentElement('afterend', resultados);
    }
    if (!mensaje) {
        mensaje = document.createElement('small');
        mensaje.className = 'buscador-cita-mensaje';
        input.insertAdjacentElement('afterend', mensaje);
    }

    input.dataset.buscadorPreparado = 'true';
    input.classList.add('buscador-cita-input');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', resultados.id || idResultados);
    input.setAttribute('aria-haspopup', 'listbox');
    input.setAttribute('aria-required', 'true');
    if (mensaje.id) input.setAttribute('aria-describedby', mensaje.id);
    input.dataset.selectId = selector.id;
    selector.classList.add('select-cita-oculto');
    selector.tabIndex = -1;
    selector.setAttribute('aria-hidden', 'true');

    input.addEventListener('input', function () {
        cerrarResultadosAlEnfocar = false;
        const opcionSeleccionada = selector.selectedOptions[0];
        if (selector.value && normalizarTextoBusqueda(input.value) !== normalizarTextoBusqueda(opcionSeleccionada?.textContent)) {
            const consulta = input.value;
            selector.value = '';
            selector.dispatchEvent(new Event('change', { bubbles: true }));
            input.value = consulta;
        }
        filtrarOpcionesSelect(input, selector);
    });
    selector.addEventListener('change', function () {
        sincronizarBuscadorSelect(input, selector);
    });
    input.addEventListener('focus', function () {
        if (cerrarResultadosAlEnfocar) {
            cerrarResultadosAlEnfocar = false;
            return;
        }
        if (selector.value) {
            input.select();
            mensaje.textContent = 'Escribe para cambiar la selección.';
            return;
        }
        filtrarOpcionesSelect(input, selector);
    });
    input.addEventListener('keydown', function (event) {
        const opciones = resultados.querySelectorAll('.buscador-cita-opcion');
        if (event.key === 'ArrowDown' && opciones.length) {
            event.preventDefault();
            opciones[0].focus();
        } else if (event.key === 'ArrowUp' && opciones.length) {
            event.preventDefault();
            opciones[opciones.length - 1].focus();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (opciones.length === 1) opciones[0].click();
            else if (opciones.length) opciones[0].focus();
        } else if (event.key === 'Escape') {
            resultados.classList.add('d-none');
            input.setAttribute('aria-expanded', 'false');
        }
    });
    resultados.addEventListener('keydown', function (event) {
        const opciones = [...resultados.querySelectorAll('.buscador-cita-opcion')];
        const indice = opciones.indexOf(document.activeElement);
        if (event.key === 'ArrowDown' && indice < opciones.length - 1) {
            event.preventDefault();
            opciones[indice + 1].focus();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (indice > 0) opciones[indice - 1].focus();
            else input.focus();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            resultados.classList.add('d-none');
            input.setAttribute('aria-expanded', 'false');
            cerrarResultadosAlEnfocar = true;
            input.focus();
        }
    });
    resultados.addEventListener('click', function (event) {
        const opcion = event.target.closest('.buscador-cita-opcion');
        if (!opcion) return;
        const registro = [...selector.options].find(item => item.value === opcion.dataset.valor);
        if (!registro) return;

        selector.value = registro.value;
        input.value = registro.textContent.trim();
        resultados.classList.add('d-none');
        input.setAttribute('aria-expanded', 'false');
        mensaje.textContent = '';
        selector.dispatchEvent(new Event('change', { bubbles: true }));
        input.focus();
    });
    input.addEventListener('blur', function () {
        setTimeout(function () {
            if (contenedor.contains(document.activeElement)) return;
            resultados.classList.add('d-none');
            input.setAttribute('aria-expanded', 'false');
        }, 0);
    });

    selector.setAttribute('aria-required', 'true');
    sincronizarBuscadorSelect(input, selector);
    filtrarOpcionesSelect(input, selector);
}

// Mantener sincronizado el texto visible con la opción seleccionada.
function sincronizarBuscadorSelect(input, selector) {
    if (!input || !selector) return;
    const opcion = selector.selectedOptions[0];
    const resultados = input.closest('.input-style')?.querySelector('.buscador-cita-resultados');
    const mensaje = input.closest('.input-style')?.querySelector('.buscador-cita-mensaje');

    input.value = opcion && !opcion.disabled ? opcion.textContent.trim() : '';
    input.disabled = selector.disabled || selector.querySelectorAll('option:not([disabled])').length === 0;
    input.removeAttribute('aria-invalid');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    resultados?.classList.add('d-none');
    if (mensaje) {
        mensaje.textContent = input.disabled
            ? `No hay ${nombrePluralBuscador(selector)} disponibles.`
            : '';
    }
}

// Buscar sin distinguir mayúsculas, tildes o espacios sobrantes.
function normalizarTextoBusqueda(valor) {
    return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function nombrePluralBuscador(selector) {
    return selector.id === 'selectVehiculoCita' ? 'vehículos' : 'clientes';
}

// Mostrar resultados, límites y mensajes dentro del buscador.
function filtrarOpcionesSelect(input, selector) {
    const contenedor = input?.closest('.input-style');
    const resultados = contenedor?.querySelector('.buscador-cita-resultados');
    const mensaje = contenedor?.querySelector('.buscador-cita-mensaje');
    if (!input || !selector || !resultados || !mensaje) return;

    resultados.replaceChildren();
    if (selector.disabled || selector.querySelectorAll('option:not([disabled])').length === 0) {
        resultados.classList.add('d-none');
        input.setAttribute('aria-expanded', 'false');
        mensaje.textContent = `No hay ${nombrePluralBuscador(selector)} disponibles.`;
        return;
    }
    const consulta = normalizarTextoBusqueda(input.value);
    if (consulta.length < 2) {
        resultados.classList.add('d-none');
        input.setAttribute('aria-expanded', 'false');
        mensaje.textContent = consulta
            ? 'Escribe al menos 2 caracteres para buscar.'
            : `Escribe al menos 2 caracteres para buscar ${nombrePluralBuscador(selector)}.`;
        return;
    }

    const coincidencias = [...selector.options].filter(opcion =>
        opcion.value && !opcion.disabled &&
        normalizarTextoBusqueda(`${opcion.textContent} ${opcion.dataset.detalle || ''}`).includes(consulta)
    );
    const limite = 30;
    const resumen = document.createElement('div');
    resumen.className = 'buscador-cita-resumen';
    resumen.textContent = coincidencias.length > limite
        ? `Mostrando ${limite} de ${coincidencias.length} resultados. Escribe más para afinar.`
        : `${coincidencias.length} ${coincidencias.length === 1 ? 'resultado' : 'resultados'}`;
    resultados.appendChild(resumen);

    if (!coincidencias.length) {
        const vacio = document.createElement('div');
        vacio.className = 'buscador-cita-sin-resultados';
        vacio.textContent = `No se encontraron ${nombrePluralBuscador(selector)} con esa búsqueda.`;
        resultados.appendChild(vacio);
    } else {
        coincidencias.slice(0, limite).forEach((registro, indice) => {
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'buscador-cita-opcion';
            boton.id = `${resultados.id}-opcion-${indice + 1}`;
            boton.dataset.valor = registro.value;
            boton.setAttribute('role', 'option');
            boton.setAttribute('aria-selected', 'false');

            const nombre = document.createElement('span');
            nombre.textContent = registro.textContent.trim();
            boton.appendChild(nombre);
            if (registro.dataset.detalle) {
                const detalle = document.createElement('small');
                detalle.textContent = registro.dataset.detalle;
                boton.appendChild(detalle);
            }
            resultados.appendChild(boton);
        });
    }

    resultados.classList.remove('d-none');
    input.setAttribute('aria-expanded', 'true');
    mensaje.textContent = '';
}

/* ------------------------------------------
   CREAR Y CONSULTAR CITAS
------------------------------------------ */

// Abrir el formulario y cargar la lista de clientes disponibles.
function abrirFormularioNuevaCita() {
    const formulario = document.querySelector('#formNuevaCita');
    const contexto = document.querySelector('#contextoCitaCotizacion');
    if (!formulario) return;

    formulario.reset();
    if (contexto) {
        contexto.textContent = '';
        contexto.classList.add('d-none');
    }

    const selectorPersona = document.querySelector('#selectPersonaCita');
    const selectorVehiculo = document.querySelector('#selectVehiculoCita');
    const inputBuscarPersona = document.querySelector('#inputBuscarPersonaCita');
    const inputBuscarVehiculo = document.querySelector('#inputBuscarVehiculoCita');
    selectorPersona.innerHTML = '<option value="" selected disabled></option>';
    selectorVehiculo.innerHTML = '<option value="" selected disabled></option>';
    selectorPersona.disabled = false;
    selectorVehiculo.disabled = true;
    if (inputBuscarPersona) inputBuscarPersona.value = '';
    if (inputBuscarVehiculo) {
        inputBuscarVehiculo.value = '';
        inputBuscarVehiculo.disabled = true;
    }

    listadoGeneralPersonas.forEach(persona => {
        const opcion = templateOptionPersona.cloneNode(true);
        const elemento = opcion.querySelector('option');
        elemento.value = persona.id_persona;
        elemento.textContent = [
            [persona.nombres, persona.apellidos].filter(Boolean).join(' '),
            persona.documento
        ].filter(Boolean).join(' · ');
        elemento.dataset.detalle = [persona.telefono, persona.correo].filter(Boolean).join(' · ');
        selectorPersona.appendChild(opcion);
    });
    selectorPersona.disabled = listadoGeneralPersonas.length === 0;
    if (inputBuscarPersona) {
        sincronizarBuscadorSelect(inputBuscarPersona, selectorPersona);
        filtrarOpcionesSelect(inputBuscarPersona, selectorPersona);
    }
    if (inputBuscarVehiculo) sincronizarBuscadorSelect(inputBuscarVehiculo, selectorVehiculo);

    document.querySelector('#inputFechaCita').min = obtenerFechaActualISO();
    abrirModalCita('#modalNuevaCita');
}

// Cargar los vehículos asociados al cliente elegido en el formulario.
async function cargarVehiculosParaCita(idPersona) {
    const selectorVehiculo = document.querySelector('#selectVehiculoCita');
    const inputBuscarVehiculo = document.querySelector('#inputBuscarVehiculoCita');
    if (!selectorVehiculo) return;

    selectorVehiculo.innerHTML = '<option value="" selected disabled></option>';
    selectorVehiculo.disabled = !idPersona;
    if (inputBuscarVehiculo) {
        inputBuscarVehiculo.value = '';
        inputBuscarVehiculo.disabled = !idPersona;
    }
    if (inputBuscarVehiculo) sincronizarBuscadorSelect(inputBuscarVehiculo, selectorVehiculo);
    if (!idPersona) return;

    try {
        const respuesta = await axios.get(`/api/listarVehiculosPorPersona/${idPersona}`);
        if (!respuesta.data.ok) {
            throw new Error(respuesta.data.mensaje || 'No se pudieron cargar los vehículos.');
        }

        const vehiculos = respuesta.data.vehiculos || [];
        vehiculos.forEach(vehiculo => {
            const opcion = templateOptionVehiculo.cloneNode(true);
            const elemento = opcion.querySelector('option');
            elemento.value = vehiculo.id_vehiculo;
            elemento.textContent = [
                vehiculo.placa,
                [vehiculo.marca, vehiculo.modelo].filter(Boolean).join(' ')
            ].filter(Boolean).join(' · ');
            elemento.dataset.detalle = [vehiculo.anio, vehiculo.vin].filter(Boolean).join(' · ');
            selectorVehiculo.appendChild(opcion);
        });
        selectorVehiculo.disabled = vehiculos.length === 0;
        if (inputBuscarVehiculo) {
            sincronizarBuscadorSelect(inputBuscarVehiculo, selectorVehiculo);
            filtrarOpcionesSelect(inputBuscarVehiculo, selectorVehiculo);
        }

        if (vehiculos.length === 0) {
            mostrarToast('info', 'Sin vehículos registrados', 'Este cliente todavía no tiene vehículos asociados.');
        }
    } catch (error) {
        selectorVehiculo.disabled = true;
        if (inputBuscarVehiculo) sincronizarBuscadorSelect(inputBuscarVehiculo, selectorVehiculo);
        console.error('Error cargando vehículos para la cita:', error);
        mostrarToast('error', 'No se cargaron los vehículos', error.response?.data?.mensaje || error.message);
    }
}

// Comprobar que la fecha y hora de la cita no sean anteriores al momento actual.
function validarFechaHoraCita(fecha, hora) {
    if (!fecha || !hora) {
        mostrarToast('advertencia', 'Faltan datos', 'Seleccione la fecha y la hora de la cita.');
        return false;
    }

    const [anio, mes, dia] = fecha.split('-').map(Number);
    const [horas, minutos] = hora.split(':').map(Number);
    const fechaHora = new Date(anio, mes - 1, dia, horas, minutos);

    if (Number.isNaN(fechaHora.getTime()) || fechaHora < new Date()) {
        mostrarToast('advertencia', 'Fecha u hora inválida', 'La cita debe programarse para ahora o una fecha futura.');
        return false;
    }

    return true;
}

// Confirmar que el usuario haya seleccionado un resultado válido del buscador.
function validarSeleccionBuscadorCita(input, selector, nombre) {
    const opcion = [...selector.options].find(item => item.value === selector.value && !item.disabled);
    const valido = Boolean(opcion) && !selector.disabled;
    input.setAttribute('aria-invalid', String(!valido));

    if (!valido) {
        input.focus();
        const mensaje = input.closest('.input-style')?.querySelector('.buscador-cita-mensaje');
        if (mensaje) mensaje.textContent = `Busca y selecciona un ${nombre} de la lista.`;
    }

    return valido;
}

// Registrar una cita y actualizar el listado visible.
async function registrarCita() {
    if (enviandoCita) return;

    const idPersona = document.querySelector('#selectPersonaCita').value;
    const idVehiculo = document.querySelector('#selectVehiculoCita').value;
    const fechaCita = document.querySelector('#inputFechaCita').value;
    const horaCita = document.querySelector('#inputHoraCita').value;
    const motivo = document.querySelector('#inputMotivoCita').value.trim();

    const inputBuscarPersona = document.querySelector('#inputBuscarPersonaCita');
    const inputBuscarVehiculo = document.querySelector('#inputBuscarVehiculoCita');
    if (!validarSeleccionBuscadorCita(inputBuscarPersona, document.querySelector('#selectPersonaCita'), 'cliente')) {
        mostrarToast('advertencia', 'Selecciona un cliente', 'Busca el cliente y elige uno de los resultados.');
        return;
    }
    if (!validarSeleccionBuscadorCita(inputBuscarVehiculo, document.querySelector('#selectVehiculoCita'), 'vehículo')) {
        mostrarToast('advertencia', 'Selecciona un vehículo', 'Busca el vehículo y elige uno de los resultados.');
        return;
    }
    if (!sucursalActual?.id_sucursal) {
        mostrarToast('error', 'Sucursal no disponible', 'No se pudo determinar la sucursal del mecánico.');
        return;
    }
    if (!validarFechaHoraCita(fechaCita, horaCita)) return;

    enviandoCita = true;
    const boton = document.querySelector('#btnRegistrarCita');
    boton.disabled = true;

    try {
        const respuesta = await axios.post('/api/registrarCita', {
            id_persona: Number(idPersona),
            id_sucursal: Number(sucursalActual.id_sucursal),
            id_vehiculo: Number(idVehiculo),
            fecha_cita: fechaCita,
            hora_cita: horaCita,
            motivo: motivo || null
        });

        if (!respuesta.data.ok) {
            throw new Error(respuesta.data.mensaje || 'No se pudo registrar la cita.');
        }

        await cargarCitas();
        listarCitas();
        cerrarModalCita('#modalNuevaCita');
        mostrarToast('exito', 'Cita registrada', 'La cita se registró correctamente.');
    } catch (error) {
        console.error('Error registrando cita:', error);
        mostrarToast('error', 'No se pudo registrar la cita', error.response?.data?.mensaje || error.message);
    } finally {
        enviandoCita = false;
        boton.disabled = false;
    }
}

// Consultar los datos completos de la cita y mostrar el modal de detalle.
async function abrirDetalleCita(idCita) {
    citaDetalleActual = null;
    try {
        const respuesta = await axios.get(`/api/buscarCitaPorId/${idCita}`);
        if (!respuesta.data.ok || !respuesta.data.cita) {
            throw new Error(respuesta.data.mensaje || 'No se pudo cargar el detalle de la cita.');
        }

        const cita = respuesta.data.cita;
        citaDetalleActual = cita;
        document.querySelector('#verCitaId').value = cita.id_cita;
        document.querySelector('#verCitaCodigo').textContent = `CIT-${String(cita.id_cita).padStart(4, '0')}`;
        document.querySelector('#verCitaFecha').textContent = formatearFechaDashboard(cita.fecha_cita);
        document.querySelector('#verCitaHora').textContent = String(cita.hora_cita || '—').slice(0, 5);

        const estado = document.querySelector('#verCitaEstado');
        estado.className = `badge badge-estado ${obtenerClaseEstado(cita.estado)}`;
        estado.textContent = cita.estado || 'Sin definir';

        const valores = {
            '#verCitaClienteDocumento': cita.documento,
            '#verCitaClienteNombre': [cita.cliente_nombres, cita.cliente_apellidos].filter(Boolean).join(' '),
            '#verCitaClienteTelefono': cita.cliente_telefono,
            '#verCitaClienteCorreo': cita.cliente_correo,
            '#verCitaClienteDireccion': cita.cliente_direccion,
            '#verCitaVehiculoPlaca': cita.placa,
            '#verCitaVehiculoMarcaModelo': [cita.marca, cita.modelo].filter(Boolean).join(' '),
            '#verCitaVehiculoAnio': cita.anio,
            '#verCitaVehiculoColor': cita.color,
            '#verCitaVehiculoVin': cita.vin,
            '#verCitaSucursal': cita.sucursal_nombre,
            '#verCitaMotivo': cita.motivo
        };

        Object.entries(valores).forEach(([selector, valor]) => {
            document.querySelector(selector).textContent = valor || '—';
        });
        abrirModalCita('#modalVerCita');
    } catch (error) {
        console.error('Error cargando el detalle de la cita:', error);
        mostrarToast('error', 'No se pudo abrir la cita', error.response?.data?.mensaje || error.message);
    }
}

// Mostrar un modal de Bootstrap usando su instancia existente.
function abrirModalCita(selector) {
    const modal = document.querySelector(selector);
    if (modal) bootstrap.Modal.getOrCreateInstance(modal).show();
}

// Cerrar un modal de Bootstrap y retirar el foco antes de ocultarlo.
function cerrarModalCita(selector) {
    const modal = document.querySelector(selector);
    if (!modal) return;
    if (modal.contains(document.activeElement)) document.activeElement.blur();
    bootstrap.Modal.getOrCreateInstance(modal).hide();
}

// Confirmar y crear una orden de trabajo asociada a una cita pendiente.
async function tomarCita(idCita, boton) {
    const cita = listadoGeneralCitas.find(item => Number(item.id_cita) === Number(idCita));
    if (!cita) {
        mostrarToast('advertencia', 'Cita no disponible', 'Actualice la lista e inténtelo nuevamente.');
        return;
    }
    if (String(cita.estado).toUpperCase() !== 'PENDIENTE' || Number(cita.tiene_ot) === 1) {
        mostrarToast('advertencia', 'Cita no disponible', 'Solo se pueden tomar citas pendientes sin una orden asociada.');
        return;
    }

    const confirmar = await confirmarAccionModal({
        titulo: 'Tomar cita y crear orden',
        mensaje: 'Se creará una orden de trabajo vinculada a esta cita. ¿Desea continuar?',
        textoConfirmar: 'Crear orden'
    });
    if (!confirmar) return;

    boton.disabled = true;
    try {
        const respuesta = await axios.post('/api/registrarOrden', {
            id_cita: Number(cita.id_cita),
            id_persona: Number(cita.id_persona),
            id_sucursal: Number(cita.id_sucursal || sucursalActual?.id_sucursal),
            id_vehiculo: Number(cita.id_vehiculo),
            observacion: cita.motivo || null,
            fecha_atencion: obtenerFechaActualISO(),
            ids_mecanicos: mecanicoActual ? [Number(mecanicoActual)] : [],
            items: []
        });

        if (!respuesta.data.ok) {
            throw new Error(respuesta.data.mensaje || 'No se pudo crear la orden de trabajo.');
        }

        await Promise.all([cargarOrdenes(), cargarCitas()]);
        listarCitas();
        mostrarToast('exito', 'Orden creada', 'La cita se convirtió en una orden de trabajo.');
    } catch (error) {
        console.error('Error creando una orden desde la cita:', error);
        mostrarToast('error', 'No se pudo crear la orden', error.response?.data?.mensaje || error.message);
    } finally {
        boton.disabled = false;
    }
}

// Cambiar el estado de una cita usando el modal compartido de confirmación.
async function actualizarEstadoCita(idCita, estadoNuevo, boton) {
    const cancelar = estadoNuevo === 'CANCELADA';
    const confirmar = await confirmarAccionModal({
        titulo: cancelar ? 'Cancelar cita' : 'Actualizar cita',
        mensaje: cancelar ? '¿Está seguro de cancelar esta cita?' : '¿Desea continuar con esta acción?',
        textoConfirmar: cancelar ? 'Cancelar cita' : 'Confirmar',
        peligro: cancelar
    });
    if (!confirmar) return;

    boton.disabled = true;
    try {
        const respuesta = await axios.patch(`/api/actualizarEstadoCita/${idCita}`, { estado: estadoNuevo });
        if (!respuesta.data.ok) {
            throw new Error(respuesta.data.mensaje || 'No se pudo actualizar la cita.');
        }

        await cargarCitas();
        listarCitas();
        mostrarToast('exito', 'Cita cancelada', 'El estado de la cita se actualizó correctamente.');
    } catch (error) {
        console.error('Error actualizando la cita:', error);
        mostrarToast('error', 'No se pudo actualizar la cita', error.response?.data?.mensaje || error.message);
    } finally {
        boton.disabled = false;
    }
}

// Eliminar una cita sin orden asociada después de pedir confirmación.
async function eliminarCita(idCita, boton) {
    const confirmar = await confirmarAccionModal({
        titulo: 'Eliminar cita',
        mensaje: '¿Está seguro de eliminar esta cita?',
        textoConfirmar: 'Eliminar',
        peligro: true
    });
    if (!confirmar) return;

    boton.disabled = true;
    try {
        const respuesta = await axios.delete(`/api/eliminarCita/${idCita}`);
        if (!respuesta.data.ok) {
            throw new Error(respuesta.data.mensaje || 'No se pudo eliminar la cita.');
        }

        await cargarCitas();
        listarCitas();
        mostrarToast('exito', 'Cita eliminada', 'La cita se eliminó correctamente.');
    } catch (error) {
        console.error('Error eliminando la cita:', error);
        mostrarToast('error', 'No se pudo eliminar la cita', error.response?.data?.mensaje || error.message);
    } finally {
        boton.disabled = false;
    }
}

// Conectar las acciones de filas que se crean desde la plantilla de cita.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.btn-ver-cita, .btn-tomar-cita, .btn-cancelar-cita, .btn-eliminar-cita');
    if (!boton) return;

    const idCita = boton.dataset.id;
    if (boton.classList.contains('btn-ver-cita')) await abrirDetalleCita(idCita);
    if (boton.classList.contains('btn-tomar-cita')) await tomarCita(idCita, boton);
    if (boton.classList.contains('btn-cancelar-cita')) await actualizarEstadoCita(idCita, 'CANCELADA', boton);
    if (boton.classList.contains('btn-eliminar-cita')) await eliminarCita(idCita, boton);
});

// Abrir una cotización nueva con los datos de la cita que se está consultando.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnCrearCotizacionDesdeCita');
    if (!boton) return;
    await abrirCotizacionDesdeCita(boton);
});

// Preparar el formulario de cotización con el cliente y vehículo de la cita seleccionada.
async function abrirCotizacionDesdeCita(boton) {
    const cita = citaDetalleActual;
    const citaListado = listadoGeneralCitas.find(item => Number(item.id_cita) === Number(cita?.id_cita));
    const estado = String(cita?.estado || '').toUpperCase();
    const tieneOrden = Number(citaListado?.tiene_ot) === 1 ||
        listadoGeneralOrdenes.some(orden => Number(orden.id_cita) === Number(cita?.id_cita));

    if (!cita || !['PENDIENTE', 'CONFIRMADA'].includes(estado) || tieneOrden) {
        mostrarToast('advertencia', 'Cita no disponible', 'Solo se pueden cotizar citas pendientes o confirmadas sin una OT asociada.');
        return;
    }

    if (boton.disabled) return;
    boton.disabled = true;
    let modalNuevaCotizacion = null;

    try {
        modalNuevaCotizacion = obtenerModalNuevaCotizacionDisponible();
        limpiarFormularioCotizacion();
        await cargarCatalogosOrden(cita.id_sucursal);

        clienteCotizacionActual = {
            id_persona: cita.id_persona,
            nombres: cita.cliente_nombres,
            apellidos: cita.cliente_apellidos,
            documento: cita.documento,
            telefono: cita.cliente_telefono
        };
        vehiculoCotizacionActual = cita;

        const placa = document.querySelector('#inputPlacaCotizacion');
        const botonBuscarPlaca = document.querySelector('#btnBuscarPlaca');
        if (placa) {
            placa.value = cita.placa || '';
            placa.disabled = true;
        }
        if (botonBuscarPlaca) botonBuscarPlaca.disabled = true;
        document.querySelector('#textareaObservacionesCotizacion').value = cita.motivo || '';
        mostrarInfoClienteCotizacion(clienteCotizacionActual, vehiculoCotizacionActual);

        const modalDetalle = document.querySelector('#modalVerCita');
        const abrirFormulario = function () {
            bootstrap.Modal.getOrCreateInstance(modalNuevaCotizacion).show();
        };

        if (modalDetalle.classList.contains('show')) {
            modalDetalle.addEventListener('hidden.bs.modal', abrirFormulario, { once: true });
            bootstrap.Modal.getOrCreateInstance(modalDetalle).hide();
        } else {
            abrirFormulario();
        }
    } catch (error) {
        console.error('Error preparando cotización desde cita:', error);
        if (modalNuevaCotizacion?.dataset.modalTemporal === 'true') modalNuevaCotizacion.remove();
        mostrarToast('error', 'No se pudo iniciar la cotización', error.response?.data?.mensaje || error.message || 'Inténtalo nuevamente.');
    } finally {
        boton.disabled = false;
    }
}

// Obtener el modal del formulario; desde citas se monta su copia sin insertar el listado completo.
function obtenerModalNuevaCotizacionDisponible() {
    const modalExistente = document.querySelector('#modalNuevaCotizacion');
    if (modalExistente) return modalExistente;

    const modalPlantilla = templateContenedorCotizaciones.querySelector('#modalNuevaCotizacion');
    if (!modalPlantilla) throw new Error('No se encontró la plantilla del formulario de cotización.');

    const modal = modalPlantilla.cloneNode(true);
    modal.dataset.modalTemporal = 'true';
    document.body.appendChild(modal);
    return modal;
}

// MÓDULO DE COTIZACIONES
// Gestiona el listado y el formulario: búsqueda por placa, conceptos, edición, kilometraje y estado.
btnMenuCotizaciones.addEventListener('click', async function (event) {
    event.preventDefault();
    contenedorReactivo.innerHTML = '';
    const clone = templateContenedorCotizaciones.cloneNode(true);
    fragmento.appendChild(clone);
    contenedorReactivo.appendChild(fragmento);
    paginaCotizacionesListado = 1;
    sincronizarSelectorPorPagina('cotizaciones', porPaginaCotizacionesListado);
    filtroCotizacionActual = 'todas';
    busquedaCotizacionListadoActual = '';
    enlazarFiltrosCotizacionesListado();
    await cargarCotizaciones();
    listarCotizacionesListado();
    cerrarMenuEnMovil();
});

/* ==========================================
   LISTAR Y FILTRAR COTIZACIONES
========================================== */

function obtenerCotizacionesFiltradas() {
    return listadoGeneralCotizaciones.filter(cotizacion => {
        const estado = String(cotizacion.estado || '').toUpperCase();
        const codigo = `COT-${String(cotizacion.id_cotizacion || '').padStart(4, '0')}`;
        const datosCotizacion = [
            codigo,
            cotizacion.id_cotizacion,
            cotizacion.cliente_nombres,
            cotizacion.cliente_apellidos,
            cotizacion.cliente_documento,
            cotizacion.placa
        ].join(' ').toLowerCase();

        const coincideEstado = filtroCotizacionActual === 'todas' ||
            estado === filtroCotizacionActual.toUpperCase();
        const coincideBusqueda = datosCotizacion.includes(
            busquedaCotizacionListadoActual.trim().toLowerCase()
        );

        return coincideEstado && coincideBusqueda;
    });
}

// Construir una fila de cotización y habilitar acciones según su estado y vínculo con una OT.
function crearFilaCotizacionListado(cotizacion) {
    const fila = templateFilaCotizacionListado.cloneNode(true);
    const elemento = fila.querySelector('tr');
    const cliente = [cotizacion.cliente_nombres, cotizacion.cliente_apellidos]
        .filter(Boolean).join(' ');
    const vehiculo = [
        cotizacion.placa,
        [cotizacion.marca, cotizacion.modelo].filter(Boolean).join(' ')
    ].filter(Boolean).join(' · ');
    const estado = fila.querySelector('.estado-cotizacion');

    fila.querySelector('.codigo-cotizacion').textContent =
        `COT-${String(cotizacion.id_cotizacion).padStart(4, '0')}`;
    fila.querySelector('.fecha-cotizacion').textContent =
        formatearFechaDashboard(cotizacion.fecha_cotizacion);
    fila.querySelector('.cliente-cotizacion').textContent = cliente || '—';
    fila.querySelector('.vehiculo-cotizacion').textContent = vehiculo || '—';
    fila.querySelector('.monto-cotizacion').textContent =
        `S/ ${Number(cotizacion.monto_cotizacion || 0).toFixed(2)}`;
    estado.classList.add(obtenerClaseEstado(cotizacion.estado));
    estado.textContent = cotizacion.estado || 'Sin definir';

    elemento.dataset.idCotizacion = cotizacion.id_cotizacion;
    const botonVer = elemento.querySelector('.item-cotizacion');
    if (botonVer) botonVer.dataset.id = cotizacion.id_cotizacion;
    const estadoActual = String(cotizacion.estado || '').toUpperCase();
    const tieneOrden = Number(cotizacion.tiene_ot) === 1;
    const botonEditar = elemento.querySelector('.btn-editar-cotizacion');
    if (botonEditar) {
        botonEditar.dataset.id = cotizacion.id_cotizacion;
        const puedeEditar = estadoActual === 'PENDIENTE' && !tieneOrden;
        botonEditar.disabled = !puedeEditar;
        botonEditar.classList.toggle('d-none', !puedeEditar);
    }

    const puedeCambiarEstado = estadoActual === 'PENDIENTE' && !tieneOrden;
    elemento.querySelectorAll('.btn-aprobar-cotizacion, .btn-rechazar-cotizacion')
        .forEach(boton => {
            boton.dataset.id = cotizacion.id_cotizacion;
            boton.disabled = !puedeCambiarEstado;
            boton.classList.toggle('d-none', !puedeCambiarEstado);
        });

    const botonPendiente = elemento.querySelector('.btn-pendiente-cotizacion');
    if (botonPendiente) {
        botonPendiente.dataset.id = cotizacion.id_cotizacion;
        const puedeMarcarPendiente = estadoActual === 'RECHAZADA' && !tieneOrden;
        botonPendiente.disabled = !puedeMarcarPendiente;
        botonPendiente.classList.toggle('d-none', !puedeMarcarPendiente);
    }

    return fila;
}

function listarCotizacionesListado() {
    const tbodyCotizacionesListado = document.querySelector('#tablaCotizacionesListado');
    const mensajeVacio = document.querySelector('#vacioCotizacionesListado');
    const cotizaciones = obtenerCotizacionesFiltradas();
    const paginacion = renderizarListadoPaginado(
        cotizaciones,
        paginaCotizacionesListado,
        porPaginaCotizacionesListado,
        tbodyCotizacionesListado,
        crearFilaCotizacionListado
    );

    paginaCotizacionesListado = paginacion.pagina;
    document.querySelector('#contadorCotizacionesListado').textContent = paginacion.totalRegistros;
    mensajeVacio.classList.toggle('d-none', paginacion.totalRegistros > 0);
    actualizarPaginacionListado(paginacion, {
        info: document.querySelector('#infoPaginacionCotizacionesListado'),
        pagina: document.querySelector('#paginaCotizacionesListado'),
        salto: document.querySelector('.input-ir-pagina-listado[data-vista="cotizaciones"]'),
        anterior: document.querySelector('#btnCotizacionesListadoAnterior'),
        siguiente: document.querySelector('#btnCotizacionesListadoSiguiente')
    });
}

function enlazarFiltrosCotizacionesListado() {
    const botonesFiltro = document.querySelectorAll('#cotizaciones .filtro-cotizacion-listado');
    const inputBuscar = document.querySelector('#inputBuscarCotizacionListado');
    const selectorPorPagina = document.querySelector('#porPaginaCotizacionesListado');

    botonesFiltro.forEach(boton => {
        boton.addEventListener('click', function () {
            botonesFiltro.forEach(item => item.classList.remove('active'));
            this.classList.add('active');
            filtroCotizacionActual = this.dataset.filtro || 'todas';
            paginaCotizacionesListado = 1;
            listarCotizacionesListado();
        });
    });

    inputBuscar.addEventListener('input', function () {
        busquedaCotizacionListadoActual = this.value;
        paginaCotizacionesListado = 1;
        listarCotizacionesListado();
    });

    selectorPorPagina.addEventListener('change', function () {
        porPaginaCotizacionesListado = Number(this.value) || 10;
        guardarPreferenciaPaginacion('cotizaciones', porPaginaCotizacionesListado);
        paginaCotizacionesListado = 1;
        listarCotizacionesListado();
    });

    enlazarBotonesPaginacion(
        document.querySelector('#btnCotizacionesListadoAnterior'),
        document.querySelector('#btnCotizacionesListadoSiguiente'),
        () => paginaCotizacionesListado,
        pagina => { paginaCotizacionesListado = pagina; },
        listarCotizacionesListado
    );
}

/* ------------------------------------------
   FORMULARIO Y DETALLE DE COTIZACIONES
------------------------------------------ */

// Reinicia el formulario y el estado temporal antes de crear una cotización.
function limpiarFormularioCotizacion() {
    cotizacionEnEdicion = null;
    clienteCotizacionActual = null;
    vehiculoCotizacionActual = null;
    itemsCotizacion = [];
    busquedaServicioCotizacion = '';
    busquedaProductoCotizacion = '';

    const titulo = document.querySelector('#modalNuevaCotizacionLabel');
    const botonGuardar = document.querySelector('#btnGenerarCotizacion');
    const botonLimpiar = document.querySelector('#btnLimpiarCotizacion');
    if (titulo) titulo.innerHTML = '<i class="bi bi-file-earmark-plus me-2"></i>Nueva Cotización';
    if (botonGuardar) botonGuardar.innerHTML = '<i class="bi bi-file-earmark-text me-1"></i>GENERAR COTIZACIÓN';
    if (botonLimpiar) botonLimpiar.classList.remove('d-none');

    const placa = document.querySelector('#inputPlacaCotizacion');
    const kilometraje = document.querySelector('#inputKilometrajeCotizacion');
    const fecha = document.querySelector('#inputFechaCotizacion');
    const observacion = document.querySelector('#textareaObservacionesCotizacion');
    const busquedaServicio = document.querySelector('#inputBuscarServicioCotizacion');
    const busquedaProducto = document.querySelector('#inputBuscarProductoCotizacion');
    const contenedorInfo = document.querySelector('#contenedorInfoClienteCotizacion');
    const contenedorVacio = document.querySelector('#contenedorVacioCliente');
    const botonBuscar = document.querySelector('#btnBuscarPlaca');

    if (placa) { placa.value = ''; placa.disabled = false; }
    if (botonBuscar) botonBuscar.disabled = false;
    if (kilometraje) { kilometraje.value = ''; kilometraje.disabled = false; }
    if (fecha) fecha.value = obtenerFechaActualISO();
    if (observacion) observacion.value = '';
    if (busquedaServicio) busquedaServicio.value = '';
    if (busquedaProducto) busquedaProducto.value = '';
    if (contenedorInfo) contenedorInfo.classList.add('d-none');
    if (contenedorVacio) contenedorVacio.classList.remove('d-none');

    [
        ['clienteNombre', '—'], ['clienteDocumento', '—'], ['clienteTelefono', '—'],
        ['vehiculoPlaca', '—'], ['vehiculoMarcaModelo', '—'], ['vehiculoAnio', '—'],
        ['vehiculoVin', '—'], ['vehiculoMotor', '—'], ['vehiculoChasis', '—'], ['vehiculoObservaciones', '—']
    ].forEach(([id, valor]) => {
        const elemento = document.getElementById(id);
        if (elemento) elemento.textContent = valor;
    });

    poblarListaServiciosDisponibles();
    poblarListaProductosDisponibles();
    listarItemsCotizacion();
    recalcularTotalesCotizacion();
}

// Completa los datos del cliente y del vehículo encontrados por placa.
function mostrarInfoClienteCotizacion(persona, vehiculo) {
    const nombre = [persona.nombres, persona.apellidos].filter(Boolean).join(' ').trim();
    const marcaModelo = [vehiculo.marca, vehiculo.modelo].filter(Boolean).join(' ');
    const campos = {
        clienteNombre: nombre || '—',
        clienteDocumento: persona.documento || '—',
        clienteTelefono: persona.telefono || '—',
        vehiculoPlaca: vehiculo.placa || '—',
        vehiculoMarcaModelo: marcaModelo || '—',
        vehiculoAnio: vehiculo.anio || '—',
        vehiculoVin: vehiculo.vin || '—',
        vehiculoMotor: vehiculo.numero_motor || '—',
        vehiculoChasis: vehiculo.numero_chasis || '—',
        vehiculoObservaciones: vehiculo.observaciones || '—'
    };
    Object.entries(campos).forEach(([id, valor]) => {
        const elemento = document.getElementById(id);
        if (elemento) elemento.textContent = valor;
    });

    document.querySelector('#contenedorInfoClienteCotizacion')?.classList.remove('d-none');
    document.querySelector('#contenedorVacioCliente')?.classList.add('d-none');
}

// Pinta los conceptos actuales en la tabla del formulario.
function listarItemsCotizacion() {
    const contenedor = document.querySelector('#contenedorItemsCotizacion');
    if (!contenedor) return;
    contenedor.innerHTML = '';

    const hayItems = itemsCotizacion.length > 0;
    document.querySelector('#contenedorVacioItemsCotizacion')?.classList.toggle('d-none', hayItems);
    document.querySelector('#contenedorTablaItemsCotizacion')?.classList.toggle('d-none', !hayItems);

    itemsCotizacion.forEach((item, index) => {
        const fila = templateFilaItemCotizacion.cloneNode(true);
        fila.querySelector('.tipo-item').textContent = item.tipo || (item.id_producto ? 'PRODUCTO' : 'SERVICIO');
        fila.querySelector('.descripcion-item').textContent = item.descripcion || 'Concepto';
        const cantidad = fila.querySelector('.input-cantidad-item');
        cantidad.value = item.cantidad;
        cantidad.dataset.index = index;
        fila.querySelector('.precio-item').textContent = `S/ ${Number(item.precio_unitario).toFixed(2)}`;
        fila.querySelector('.subtotal-item').textContent = `S/ ${Number(item.subtotal).toFixed(2)}`;
        fila.querySelector('.btn-restar-item').dataset.index = index;
        fila.querySelector('.btn-sumar-item').dataset.index = index;
        fila.querySelector('.btn-quitar-item').dataset.index = index;
        contenedor.appendChild(fila);
    });
}

// Obtiene los servicios que coinciden con la búsqueda actual.
function obtenerServiciosCotizacionFiltrados() {
    const busqueda = busquedaServicioCotizacion.trim().toLowerCase();
    if (!busqueda) return [];

    return listadoGeneralServicios.filter(servicio =>
        String(servicio.nombre || '').toLowerCase().includes(busqueda)
    );
}

// Pinta los servicios disponibles para añadir a la cotización.
function poblarListaServiciosDisponibles() {
    const contenedor = document.querySelector('#listaServiciosDisponibles');
    const envoltura = document.querySelector('#contenedorResultadosServiciosCotizacion');
    const vacio = document.querySelector('#contenedorVacioServiciosDisponibles');
    if (!contenedor || !envoltura || !vacio) return;
    contenedor.innerHTML = '';

    const consulta = busquedaServicioCotizacion.trim().toLowerCase();
    envoltura.classList.toggle('d-none', !consulta);
    if (!consulta) {
        vacio.classList.add('d-none');
        return;
    }

    const servicios = obtenerServiciosCotizacionFiltrados();
    vacio.classList.toggle('d-none', servicios.length > 0);
    servicios.forEach(servicio => {
        const fila = templateItemServicioDisponible.cloneNode(true);
        const precio = Number(servicio.precio_regular ?? servicio.precio_base ?? 0);
        fila.querySelector('.nombre-servicio').textContent = servicio.nombre || 'Servicio';
        fila.querySelector('.precio-servicio').textContent = `S/ ${precio.toFixed(2)}`;
        const boton = fila.querySelector('.btn-agregar-servicio-lista');
        boton.dataset.id = servicio.id_servicio;
        boton.setAttribute('aria-label', `Agregar servicio ${servicio.nombre || ''}`);
        contenedor.appendChild(fila);
    });
}

// Obtiene los productos que coinciden con la búsqueda actual.
function obtenerProductosCotizacionFiltrados() {
    const busqueda = busquedaProductoCotizacion.trim().toLowerCase();
    if (!busqueda) return [];

    return listadoGeneralProductos.filter(producto =>
        [producto.nombre, producto.marca, producto.codigo].some(valor =>
            String(valor || '').toLowerCase().includes(busqueda)
        )
    );
}

// Pinta los productos disponibles para añadir a la cotización.
function poblarListaProductosDisponibles() {
    const contenedor = document.querySelector('#listaProductosDisponibles');
    const envoltura = document.querySelector('#contenedorResultadosProductosCotizacion');
    const vacio = document.querySelector('#contenedorVacioProductosDisponibles');
    if (!contenedor || !envoltura || !vacio) return;
    contenedor.innerHTML = '';

    const consulta = busquedaProductoCotizacion.trim().toLowerCase();
    envoltura.classList.toggle('d-none', !consulta);
    if (!consulta) {
        vacio.classList.add('d-none');
        return;
    }

    const productos = obtenerProductosCotizacionFiltrados();
    vacio.classList.toggle('d-none', productos.length > 0);
    productos.forEach(producto => {
        const fila = templateItemProductoDisponible.cloneNode(true);
        const precio = Number(producto.precio_venta || 0);
        fila.querySelector('.nombre-producto').textContent = producto.nombre || 'Producto';
        fila.querySelector('.precio-producto').textContent = `S/ ${precio.toFixed(2)}`;
        const boton = fila.querySelector('.btn-agregar-producto-lista');
        boton.dataset.id = producto.id_producto;
        boton.setAttribute('aria-label', `Agregar producto ${producto.nombre || ''}`);
        contenedor.appendChild(fila);
    });
}

// Recalcula el importe y desglose de IGV para los precios incluidos en los conceptos.
function recalcularTotalesCotizacion() {
    const total = itemsCotizacion.reduce((suma, item) => suma + Number(item.subtotal || 0), 0);
    const tasa = Number(cotizacionEnEdicion?.tasa_igv ?? cotizacionEnEdicion?.sucursal_igv ?? sucursalActual?.igv ?? 18);
    const divisor = 1 + tasa / 100;
    const subtotal = divisor ? total / divisor : total;
    const igv = total - subtotal;
    const textoTotal = `S/ ${total.toFixed(2)}`;

    const importe = document.querySelector('#contenedorSubtotalCotizacion');
    const resumenSubtotal = document.querySelector('#contenedorResumenSubtotal');
    const resumenIgv = document.querySelector('#contenedorResumenIGV');
    const totalFinal = document.querySelector('#contenedorTotalFinalCotizacion');
    const etiquetaIgv = document.querySelector('#etiquetaIGVCotizacion');
    const pill = document.querySelector('#pillTotalCotizacion');
    if (importe) importe.textContent = textoTotal;
    if (resumenSubtotal) resumenSubtotal.textContent = `S/ ${subtotal.toFixed(2)}`;
    if (resumenIgv) resumenIgv.textContent = `S/ ${igv.toFixed(2)}`;
    if (totalFinal) totalFinal.textContent = textoTotal;
    if (etiquetaIgv) etiquetaIgv.textContent = `IGV (${tasa}%):`;
    if (pill) pill.textContent = textoTotal;
}

// Busca una placa y establece el cliente y vehículo de la cotización nueva.
async function buscarVehiculoCotizacion() {
    const placaInput = document.querySelector('#inputPlacaCotizacion');
    const placa = placaInput?.value.trim().toUpperCase();
    if (!placa) {
        mostrarToast('advertencia', 'Placa vacía', 'Ingrese una placa para buscar.');
        return;
    }

    try {
        const respuesta = await axios.get(`/api/buscarVehiculoPorPlaca/${encodeURIComponent(placa)}`);
        const vehiculo = respuesta.data.vehiculo;
        if (!respuesta.data.ok || !vehiculo) throw new Error(respuesta.data.mensaje || 'No se encontró el vehículo.');
        const persona = listadoGeneralPersonas.find(item => Number(item.id_persona) === Number(vehiculo.id_persona));
        if (!persona) throw new Error('No se encontró el cliente asociado al vehículo.');

        if (Number(vehiculoCotizacionActual?.id_vehiculo) !== Number(vehiculo.id_vehiculo)) {
            const kilometraje = document.querySelector('#inputKilometrajeCotizacion');
            if (kilometraje) kilometraje.value = '';
        }
        clienteCotizacionActual = persona;
        vehiculoCotizacionActual = vehiculo;
        mostrarInfoClienteCotizacion(persona, vehiculo);
    } catch (error) {
        console.error('Error buscando vehículo para cotizar:', error);
        clienteCotizacionActual = null;
        vehiculoCotizacionActual = null;
        document.querySelector('#contenedorInfoClienteCotizacion')?.classList.add('d-none');
        document.querySelector('#contenedorVacioCliente')?.classList.remove('d-none');
        mostrarToast('error', 'No se encontró el vehículo', error.response?.data?.mensaje || error.message);
    }
}

// Abre el formulario solo para cotizaciones pendientes y sin OT asociada.
// Carga el detalle actual para que puedan editarse cabecera y conceptos ya guardados.
async function abrirEdicionCotizacion(cotizacion) {
    if (!cotizacion || String(cotizacion.estado).toUpperCase() !== 'PENDIENTE' || Number(cotizacion.tiene_ot) === 1) {
        mostrarToast('advertencia', 'Cotización no editable', 'Solo se pueden editar cotizaciones pendientes que no estén vinculadas a una OT.');
        return;
    }

    try {
        const respuesta = await axios.get(`/api/buscarCotizacionConDetalle/${cotizacion.id_cotizacion}`);
        const detalle = respuesta.data.cotizacion;
        if (!respuesta.data.ok || !detalle) throw new Error(respuesta.data.mensaje || 'No se pudo cargar la cotización.');
        if (String(detalle.estado).toUpperCase() !== 'PENDIENTE' || Number(detalle.tiene_ot) === 1) {
            throw new Error('La cotización dejó de estar disponible para edición. Actualice el listado.');
        }

        cotizacionActual = detalle;
        cotizacionEnEdicion = detalle;
        clienteCotizacionActual = {
            id_persona: detalle.id_persona,
            nombres: detalle.cliente_nombres,
            apellidos: detalle.cliente_apellidos,
            documento: detalle.documento,
            telefono: detalle.cliente_telefono
        };
        vehiculoCotizacionActual = detalle;
        itemsCotizacion = (detalle.items || []).map(item => ({
            id_producto: item.id_producto,
            id_servicio: item.id_servicio,
            tipo: item.tipo || (item.id_producto ? 'PRODUCTO' : 'SERVICIO'),
            descripcion: item.descripcion || item.observacion || 'Concepto',
            cantidad: Number(item.cantidad || 1),
            precio_unitario: Number(item.precio_unitario || 0),
            subtotal: Number(item.subtotal ?? Number(item.cantidad || 1) * Number(item.precio_unitario || 0))
        }));
        busquedaServicioCotizacion = '';
        busquedaProductoCotizacion = '';

        if (Number(sucursalActual?.id_sucursal) !== Number(detalle.id_sucursal)) {
            const respuestaSucursal = await axios.get(`/api/listarProductosPorSucursal/${detalle.id_sucursal}`);
            listadoGeneralProductos = respuestaSucursal.data.productos || [];
            const respuestaServicios = await axios.get(`/api/listarServiciosPorSucursal/${detalle.id_sucursal}`);
            listadoGeneralServicios = respuestaServicios.data.servicios || [];
        } else {
            await cargarCatalogosOrden(detalle.id_sucursal);
        }

        document.querySelector('#modalNuevaCotizacionLabel').innerHTML = '<i class="bi bi-pencil-square me-2"></i>Editar Cotización';
        document.querySelector('#btnGenerarCotizacion').innerHTML = '<i class="bi bi-check-lg me-1"></i>GUARDAR CAMBIOS';
        document.querySelector('#btnLimpiarCotizacion')?.classList.add('d-none');
        document.querySelector('#inputPlacaCotizacion').value = detalle.placa || '';
        document.querySelector('#inputPlacaCotizacion').disabled = true;
        document.querySelector('#btnBuscarPlaca').disabled = true;
        document.querySelector('#inputKilometrajeCotizacion').value = detalle.kilometraje ?? '';
        document.querySelector('#inputFechaCotizacion').value = String(detalle.fecha_cotizacion || '').slice(0, 10);
        document.querySelector('#textareaObservacionesCotizacion').value = detalle.observacion || '';
        const busquedaServicio = document.querySelector('#inputBuscarServicioCotizacion');
        const busquedaProducto = document.querySelector('#inputBuscarProductoCotizacion');
        if (busquedaServicio) busquedaServicio.value = '';
        if (busquedaProducto) busquedaProducto.value = '';
        mostrarInfoClienteCotizacion(clienteCotizacionActual, detalle);
        listarItemsCotizacion();
        recalcularTotalesCotizacion();

        const modalDetalle = document.querySelector('#modalGestionCotizaciones');
        const abrirFormulario = function () {
            bootstrap.Modal.getOrCreateInstance(document.querySelector('#modalNuevaCotizacion')).show();
        };
        if (modalDetalle.classList.contains('show')) {
            modalDetalle.addEventListener('hidden.bs.modal', abrirFormulario, { once: true });
            bootstrap.Modal.getOrCreateInstance(modalDetalle).hide();
        } else {
            abrirFormulario();
        }
    } catch (error) {
        console.error('Error preparando la edición de cotización:', error);
        mostrarToast('error', 'No se pudo editar', error.response?.data?.mensaje || error.message);
    }
}

// Carga el detalle completo de una cotización y abre su modal de consulta.
async function abrirDetalleCotizacion(idCotizacion) {
    try {
        const respuesta = await axios.get(`/api/buscarCotizacionConDetalle/${idCotizacion}`);
        if (!respuesta.data.ok || !respuesta.data.cotizacion) {
            throw new Error(respuesta.data.mensaje || 'No se pudo cargar la cotización.');
        }
        cotizacionActual = respuesta.data.cotizacion;
        renderDetalleCotizacion(cotizacionActual);
        bootstrap.Modal.getOrCreateInstance(document.querySelector('#modalGestionCotizaciones')).show();
    } catch (error) {
        console.error('Error cargando detalle de cotización:', error);
        mostrarToast('error', 'Error al abrir cotización', error.response?.data?.mensaje || error.message);
    }
}

// Abre citas con el cliente y vehículo de la cotización ya seleccionados.
async function agendarCitaDesdeCotizacion(cotizacion) {
    if (!cotizacion?.id_persona || !cotizacion?.id_vehiculo) {
        mostrarToast('advertencia', 'Datos incompletos', 'La cotización no tiene un cliente y vehículo válidos para agendar.');
        return;
    }

    const modalDetalle = document.querySelector('#modalGestionCotizaciones');
    if (modalDetalle?.classList.contains('show')) {
        await new Promise(resolve => {
            modalDetalle.addEventListener('hidden.bs.modal', resolve, { once: true });
            bootstrap.Modal.getOrCreateInstance(modalDetalle).hide();
        });
    }

    contenedorReactivo.replaceChildren();
    contenedorReactivo.appendChild(templateContenedorCitas.cloneNode(true));
    sincronizarSelectorPorPagina('citas', porPaginaCitasListado);
    busquedaCitasListadoActual = '';
    paginaCitasListado = 1;
    const busqueda = document.querySelector('#inputBuscarCita');
    if (busqueda) busqueda.value = '';
    await cargarCitas();
    inicializarEventosCitas();
    listarCitas();

    abrirFormularioNuevaCita();
    const selectorPersona = document.querySelector('#selectPersonaCita');
    const selectorVehiculo = document.querySelector('#selectVehiculoCita');
    if (!selectorPersona || !selectorVehiculo) return;
    selectorPersona.value = cotizacion.id_persona;
    sincronizarBuscadorSelect(document.querySelector('#inputBuscarPersonaCita'), selectorPersona);
    await cargarVehiculosParaCita(cotizacion.id_persona);
    selectorVehiculo.value = cotizacion.id_vehiculo;
    sincronizarBuscadorSelect(document.querySelector('#inputBuscarVehiculoCita'), selectorVehiculo);

    const contexto = document.querySelector('#contextoCitaCotizacion');
    if (contexto) {
        contexto.textContent = `Cita desde COT-${String(cotizacion.id_cotizacion).padStart(4, '0')} · ${cotizacion.placa || ''}`;
        contexto.classList.remove('d-none');
    }
    cerrarMenuEnMovil();
}

// Pinta los datos y conceptos en el modal de detalle.
function renderDetalleCotizacion(cotizacion) {
    const texto = (id, valor) => {
        const elemento = document.getElementById(id);
        if (elemento) elemento.textContent = valor === null || valor === undefined || valor === '' ? '—' : String(valor);
    };
    const items = Array.isArray(cotizacion.items) ? cotizacion.items : [];
    const estado = String(cotizacion.estado || '').toUpperCase();
    const total = Number(cotizacion.monto_cotizacion ?? items.reduce((suma, item) => suma + Number(item.subtotal || 0), 0));
    const tasa = Number(cotizacion.tasa_igv ?? cotizacion.sucursal_igv ?? 18);
    const subtotal = Number(cotizacion.subtotal ?? total / (1 + tasa / 100));
    const igv = Number(cotizacion.igv ?? total - subtotal);
    const fecha = cotizacion.fecha_cotizacion ? String(cotizacion.fecha_cotizacion).slice(0, 10).split('-').reverse().join('/') : '—';
    const nombre = [cotizacion.cliente_nombres, cotizacion.cliente_apellidos].filter(Boolean).join(' ').trim();

    texto('detalleCodigoCotizacion', `COT-${String(cotizacion.id_cotizacion).padStart(4, '0')}`);
    texto('detalleEstadoCotizacion', estado || 'Sin definir');
    texto('detalleFechaCotizacion', fecha);
    texto('detalleValidezCotizacion', cotizacion.validez || 'No especificada');
    texto('detalleClienteCotizacion', nombre || '—');
    texto('detalleDocumentoCotizacion', cotizacion.documento);
    texto('detalleTelefonoCotizacion', cotizacion.cliente_telefono);
    texto('detalleMarcaModeloCotizacion', [cotizacion.marca, cotizacion.modelo].filter(Boolean).join(' ') || '—');
    texto('detallePlacaCotizacion', cotizacion.placa);
    texto('detalleAnioCotizacion', cotizacion.anio);
    const inputKilometraje = document.querySelector('#inputKilometrajeDetalleCotizacion');
    if (inputKilometraje) inputKilometraje.value = cotizacion.kilometraje ?? '';
    const badge = document.querySelector('#detalleEstadoCotizacion');
    if (badge) badge.className = `badge badge-estado ${obtenerClaseEstado(estado)}`;
    texto('detalleVinCotizacion', cotizacion.vin);
    texto('detalleMotorCotizacion', cotizacion.numero_motor);
    texto('detalleChasisCotizacion', cotizacion.numero_chasis);
    texto('detalleObservacionesVehiculoCotizacion', cotizacion.observaciones);
    texto('detalleSubtotalCotizacion', `S/ ${subtotal.toFixed(2)}`);
    texto('detalleEtiquetaIgvCotizacion', `IGV (${tasa}%):`);
    texto('detalleIgvCotizacion', `S/ ${igv.toFixed(2)}`);
    texto('detalleTotalCotizacion', `S/ ${total.toFixed(2)}`);
    texto('detalleObservacionCotizacion', cotizacion.observacion || 'Sin observaciones.');

    const cuerpo = document.querySelector('#detalleItemsCotizacion');
    cuerpo.innerHTML = '';
    items.forEach(item => {
        const fila = document.createElement('tr');
        const concepto = document.createElement('td');
        const tipo = document.createElement('small');
        tipo.className = 'd-block text-muted mb-1';
        tipo.textContent = item.tipo || (item.id_producto ? 'PRODUCTO' : 'SERVICIO');
        const descripcion = document.createElement('span');
        descripcion.textContent = item.descripcion || item.observacion || 'Concepto';
        concepto.append(tipo, descripcion);
        fila.appendChild(concepto);
        [Number(item.cantidad || 0).toLocaleString('es-PE'), `S/ ${Number(item.precio_unitario || 0).toFixed(2)}`, `S/ ${Number(item.subtotal || 0).toFixed(2)}`]
            .forEach((valor, indice) => {
                const celda = document.createElement('td');
                celda.textContent = valor;
                celda.className = indice === 0 ? 'text-center' : 'text-end';
                fila.appendChild(celda);
            });
        cuerpo.appendChild(fila);
    });
    document.querySelector('#detalleSinItemsCotizacion')?.classList.toggle('d-none', items.length > 0);

    const agendar = document.querySelector('#btnAgendarCitaCotizacion');
    if (agendar) agendar.disabled = !cotizacion.id_persona || !cotizacion.id_vehiculo;
}

// Guarda los cambios de cabecera y conceptos o registra una cotización nueva.
// El modo depende de si existe una cotización seleccionada para edición.
async function guardarCotizacion() {
    if (enviandoCotizacion) return;
    const boton = document.querySelector('#btnGenerarCotizacion');
    const fecha = document.querySelector('#inputFechaCotizacion')?.value;
    const kilometrajeTexto = document.querySelector('#inputKilometrajeCotizacion')?.value.trim() || '';
    const observacion = document.querySelector('#textareaObservacionesCotizacion')?.value.trim() || '';

    if (!fecha || itemsCotizacion.length === 0) {
        mostrarToast('advertencia', 'Datos incompletos', !fecha ? 'La fecha de emisión es obligatoria.' : 'Agregue al menos un producto o servicio.');
        return;
    }
    if (!clienteCotizacionActual?.id_persona || !vehiculoCotizacionActual?.id_vehiculo || !sucursalActual?.id_sucursal) {
        mostrarToast('advertencia', 'Falta cliente o vehículo', 'Busque y seleccione una placa antes de guardar.');
        return;
    }

    let kilometraje = null;
    if (kilometrajeTexto !== '') {
        if (!/^\d+$/.test(kilometrajeTexto) || !Number.isSafeInteger(Number(kilometrajeTexto)) || Number(kilometrajeTexto) > 4294967295) {
            mostrarToast('advertencia', 'Kilometraje inválido', 'Use un número entero entre 0 y 4294967295.');
            return;
        }
        kilometraje = Number(kilometrajeTexto);
    }
    if (itemsCotizacion.some(item => !Number.isFinite(Number(item.cantidad)) || Number(item.cantidad) < 1 || !Number.isFinite(Number(item.precio_unitario)) || Number(item.precio_unitario) < 0)) {
        mostrarToast('advertencia', 'Conceptos inválidos', 'Revise las cantidades y los precios de los conceptos.');
        return;
    }

    enviandoCotizacion = true;
    if (boton) boton.disabled = true;
    try {
        if (cotizacionEnEdicion) {
            if (String(cotizacionEnEdicion.estado).toUpperCase() !== 'PENDIENTE' || Number(cotizacionEnEdicion.tiene_ot) === 1) {
                throw new Error('Solo se pueden editar cotizaciones pendientes sin una OT asociada.');
            }
            const cabeceraOriginal = {
                observacion: cotizacionEnEdicion.observacion || null,
                estado: cotizacionEnEdicion.estado,
                validez: cotizacionEnEdicion.validez || null,
                fecha_cotizacion: String(cotizacionEnEdicion.fecha_cotizacion || '').slice(0, 10),
                kilometraje: cotizacionEnEdicion.kilometraje ?? null
            };
            await axios.put(`/api/editarCotizacion/${cotizacionEnEdicion.id_cotizacion}`, {
                observacion,
                estado: 'PENDIENTE',
                validez: cotizacionEnEdicion.validez || null,
                fecha_cotizacion: fecha,
                kilometraje
            });
            try {
                await axios.put(`/api/reemplazarDetallesCotizacion/${cotizacionEnEdicion.id_cotizacion}`, {
                    items: itemsCotizacion.map(item => ({
                        id_producto: item.id_producto ?? null,
                        id_servicio: item.id_servicio ?? null,
                        cantidad: Number(item.cantidad),
                        precio_unitario: Number(item.precio_unitario),
                        observacion: item.observacion || null
                    }))
                });
            } catch (errorDetalles) {
                await axios.put(`/api/editarCotizacion/${cotizacionEnEdicion.id_cotizacion}`, cabeceraOriginal);
                throw errorDetalles;
            }
            mostrarToast('exito', 'Cotización actualizada', `COT-${String(cotizacionEnEdicion.id_cotizacion).padStart(4, '0')} se guardó correctamente.`);
        } else {
            await cargarCotizaciones();
            const cotizacionActiva = listadoGeneralCotizaciones.find(cotizacion =>
                Number(cotizacion.id_vehiculo) === Number(vehiculoCotizacionActual.id_vehiculo) &&
                Number(cotizacion.id_sucursal) === Number(sucursalActual.id_sucursal) &&
                ['PENDIENTE', 'APROBADA'].includes(String(cotizacion.estado || '').toUpperCase()) &&
                Number(cotizacion.tiene_ot) !== 1
            );
            if (cotizacionActiva) throw new Error(`El vehículo ya tiene una cotización activa COT-${String(cotizacionActiva.id_cotizacion).padStart(4, '0')}.`);

            const respuesta = await axios.post('/api/registrarCotizacion', {
                id_persona: clienteCotizacionActual.id_persona,
                id_sucursal: sucursalActual.id_sucursal,
                id_vehiculo: vehiculoCotizacionActual.id_vehiculo,
                kilometraje,
                observacion,
                fecha_cotizacion: fecha,
                items: itemsCotizacion.map(item => ({
                    id_producto: item.id_producto ?? null,
                    id_servicio: item.id_servicio ?? null,
                    cantidad: Number(item.cantidad),
                    precio_unitario: Number(item.precio_unitario),
                    observacion: item.observacion || null
                }))
            });
            if (!respuesta.data.ok) throw new Error(respuesta.data.mensaje || 'No se pudo registrar la cotización.');
            mostrarToast('exito', 'Cotización registrada', `COT-${String(respuesta.data.id_cotizacion).padStart(4, '0')} se creó correctamente.`);
        }

        await cargarCotizaciones();
        if (document.querySelector('#tablaCotizacionesListado')) listarCotizacionesListado();
        bootstrap.Modal.getOrCreateInstance(document.querySelector('#modalNuevaCotizacion')).hide();
        if (cotizacionActual && cotizacionEnEdicion && Number(cotizacionActual.id_cotizacion) === Number(cotizacionEnEdicion.id_cotizacion)) {
            cotizacionActual = { ...cotizacionActual, observacion, kilometraje, fecha_cotizacion: fecha, items: itemsCotizacion };
        }
        limpiarFormularioCotizacion();
    } catch (error) {
        console.error('Error guardando cotización:', error);
        mostrarToast('error', 'No se guardó la cotización', error.response?.data?.mensaje || error.message || 'Inténtelo nuevamente.');
    } finally {
        enviandoCotizacion = false;
        if (boton) boton.disabled = false;
    }
}

// Añade un concepto de catálogo, o incrementa su cantidad si ya estaba agregado.
function agregarItemCotizacion(tipo, id) {
    const producto = tipo === 'PRODUCTO';
    const catalogo = producto ? listadoGeneralProductos : listadoGeneralServicios;
    const elemento = catalogo.find(item => Number(item[producto ? 'id_producto' : 'id_servicio']) === Number(id));
    if (!elemento) return;
    const existente = itemsCotizacion.find(item => Number(item[producto ? 'id_producto' : 'id_servicio']) === Number(id));
    if (existente) {
        existente.cantidad = Number(existente.cantidad) + 1;
        existente.subtotal = Number(existente.precio_unitario) * existente.cantidad;
    } else {
        const precio = Number(producto ? elemento.precio_venta : (elemento.precio_regular ?? elemento.precio_base) || 0);
        itemsCotizacion.push({
            id_producto: producto ? Number(id) : null,
            id_servicio: producto ? null : Number(id),
            tipo,
            descripcion: elemento.nombre || tipo,
            cantidad: 1,
            precio_unitario: precio,
            subtotal: precio
        });
    }
    listarItemsCotizacion();
    recalcularTotalesCotizacion();

    if (producto) {
        busquedaProductoCotizacion = '';
        const inputBusqueda = document.querySelector('#inputBuscarProductoCotizacion');
        if (inputBusqueda) inputBusqueda.value = '';
        poblarListaProductosDisponibles();
    } else {
        busquedaServicioCotizacion = '';
        const inputBusqueda = document.querySelector('#inputBuscarServicioCotizacion');
        if (inputBusqueda) inputBusqueda.value = '';
        poblarListaServiciosDisponibles();
    }
}

// Actualiza la cantidad de un concepto y recalcula su subtotal.
function actualizarCantidadItemCotizacion(input) {
    const item = itemsCotizacion[Number(input.dataset.index)];
    if (!item) return;

    item.cantidad = Math.max(1, Math.floor(Number(input.value) || 1));
    item.subtotal = Number(item.precio_unitario) * item.cantidad;
    listarItemsCotizacion();
    recalcularTotalesCotizacion();
}

// Guarda el kilometraje de una cotización que todavía no está vinculada a una OT.
async function actualizarKilometrajeCotizacion(boton) {
    if (Number(cotizacionActual.tiene_ot) === 1) {
        mostrarToast('advertencia', 'Cotización vinculada', 'No se puede cambiar el kilometraje de una cotización asociada a una OT.');
        return;
    }

    const input = document.querySelector('#inputKilometrajeDetalleCotizacion');
    const textoKilometraje = input?.value.trim() || '';
    if (textoKilometraje && (!/^\d+$/.test(textoKilometraje) || !Number.isSafeInteger(Number(textoKilometraje)) || Number(textoKilometraje) > 4294967295)) {
        mostrarToast('advertencia', 'Kilometraje inválido', 'Use un número entero entre 0 y 4294967295.');
        input?.focus();
        return;
    }

    enviandoKilometrajeCotizacion = true;
    boton.disabled = true;
    try {
        const kilometraje = textoKilometraje ? Number(textoKilometraje) : null;
        const respuesta = await axios.put(`/api/editarCotizacion/${cotizacionActual.id_cotizacion}`, {
            observacion: cotizacionActual.observacion || null,
            estado: cotizacionActual.estado,
            validez: cotizacionActual.validez || null,
            fecha_cotizacion: String(cotizacionActual.fecha_cotizacion || '').slice(0, 10),
            kilometraje
        });
        if (!respuesta.data.ok) throw new Error(respuesta.data.mensaje || 'No se pudo guardar el kilometraje.');

        cotizacionActual.kilometraje = kilometraje;
        await cargarCotizaciones();
        listarCotizacionesListado();
        mostrarToast('exito', 'Kilometraje actualizado', 'El kilometraje de la cotización se guardó.');
    } catch (error) {
        console.error('Error guardando kilometraje de cotización:', error);
        mostrarToast('error', 'No se guardó el kilometraje', error.response?.data?.mensaje || error.message);
    } finally {
        enviandoKilometrajeCotizacion = false;
        boton.disabled = Number(cotizacionActual?.tiene_ot) === 1;
    }
}

// Cambia el estado de una cotización y vuelve a cargar el listado.
async function actualizarEstadoCotizacionListado(boton) {
    const idCotizacion = boton.dataset.id;
    if (!idCotizacion) return;

    const marcarPendiente = boton.classList.contains('btn-pendiente-cotizacion');
    const estado = boton.classList.contains('btn-aprobar-cotizacion') ? 'APROBADA'
        : boton.classList.contains('btn-rechazar-cotizacion') ? 'RECHAZADA' : 'PENDIENTE';
    boton.disabled = true;
    try {
        const respuestaDetalle = await axios.get(`/api/buscarCotizacionConDetalle/${idCotizacion}`);
        const cotizacion = respuestaDetalle.data.cotizacion;
        if (!respuestaDetalle.data.ok || !cotizacion) {
            throw new Error(respuestaDetalle.data.mensaje || 'No se pudo verificar la cotización.');
        }

        const estadoActual = String(cotizacion.estado || '').toUpperCase();
        const tieneOrden = Number(cotizacion.tiene_ot) === 1;
        const puedeActualizar = !tieneOrden && (marcarPendiente
            ? estadoActual === 'RECHAZADA'
            : estadoActual === 'PENDIENTE');
        if (!puedeActualizar) {
            const mensaje = tieneOrden
                ? 'La cotización está vinculada a una orden de trabajo y no puede cambiar de estado.'
                : marcarPendiente
                    ? 'Solo se pueden reabrir cotizaciones rechazadas.'
                    : 'Solo se pueden aprobar o rechazar cotizaciones pendientes.';
            mostrarToast('advertencia', 'Cotización bloqueada', mensaje);
            return;
        }

        const respuesta = await axios.patch(`/api/actualizarEstadoCotizacion/${idCotizacion}`, { estado });
        if (!respuesta.data.ok) throw new Error(respuesta.data.mensaje || 'No se pudo actualizar el estado.');

        await cargarCotizaciones();
        listarCotizacionesListado();
        mostrarToast('exito', 'Estado actualizado', `La cotización ahora está ${estado.toLowerCase()}.`);
    } catch (error) {
        console.error('Error actualizando estado de cotización:', error);
        mostrarToast('error', 'No se actualizó el estado', error.response?.data?.mensaje || error.message);
    } finally {
        boton.disabled = false;
    }
}

// Maneja el evento click del control #btnNuevaCotizacionListado.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnNuevaCotizacionListado');
    if (!boton) return;

    limpiarFormularioCotizacion();
    await cargarCatalogosOrden(sucursalActual?.id_sucursal);
    bootstrap.Modal.getOrCreateInstance(document.querySelector('#modalNuevaCotizacion')).show();
});

// Maneja el evento click del control #btnBuscarPlaca.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnBuscarPlaca');
    if (!boton || !boton.closest('#modalNuevaCotizacion')) return;
    await buscarVehiculoCotizacion();
});

// Maneja el evento input del control #inputBuscarServicioCotizacion.
document.addEventListener('input', function (event) {
    const input = event.target.closest('#inputBuscarServicioCotizacion');
    if (!input) return;
    busquedaServicioCotizacion = input.value;
    poblarListaServiciosDisponibles();
});

// Maneja el evento input del control #inputBuscarProductoCotizacion.
document.addEventListener('input', function (event) {
    const input = event.target.closest('#inputBuscarProductoCotizacion');
    if (!input) return;
    busquedaProductoCotizacion = input.value;
    poblarListaProductosDisponibles();
});

// Maneja el evento click del control .btn-agregar-servicio-lista.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('.btn-agregar-servicio-lista');
    if (!boton) return;
    agregarItemCotizacion('SERVICIO', boton.dataset.id);
});

// Maneja el evento click del control .btn-agregar-producto-lista.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('.btn-agregar-producto-lista');
    if (!boton) return;
    agregarItemCotizacion('PRODUCTO', boton.dataset.id);
});

// Maneja los botones para aumentar, reducir o quitar conceptos de la cotización.
document.addEventListener('click', function (event) {
    const botonSumar = event.target.closest('.btn-sumar-item');
    const botonRestar = event.target.closest('.btn-restar-item');
    const botonQuitar = event.target.closest('.btn-quitar-item');
    const boton = botonSumar || botonRestar || botonQuitar;
    if (!boton) return;

    const indice = Number(boton.dataset.index);
    const item = itemsCotizacion[indice];
    if (!item) return;

    if (botonQuitar) {
        itemsCotizacion.splice(indice, 1);
    } else {
        item.cantidad = Math.max(1, Number(item.cantidad) + (botonSumar ? 1 : -1));
        item.subtotal = Number(item.precio_unitario) * item.cantidad;
    }

    listarItemsCotizacion();
    recalcularTotalesCotizacion();
});

// Maneja el evento click del control #btnLimpiarCotizacion.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('#btnLimpiarCotizacion');
    if (!boton) return;
    limpiarFormularioCotizacion();
});

// Maneja el evento click del control #btnGenerarCotizacion.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnGenerarCotizacion');
    if (!boton) return;
    await guardarCotizacion();
});

// Maneja el evento click del control #btnAgendarCitaCotizacion.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnAgendarCitaCotizacion');
    if (!boton || !cotizacionActual) return;
    await agendarCitaDesdeCotizacion(cotizacionActual);
});

// Maneja el evento click del control #btnGuardarKilometrajeCotizacion.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnGuardarKilometrajeCotizacion');
    if (!boton || !cotizacionActual || enviandoKilometrajeCotizacion) return;
    await actualizarKilometrajeCotizacion(boton);
});

// Maneja el evento click de las acciones de estado de una cotización.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.btn-aprobar-cotizacion, .btn-rechazar-cotizacion, .btn-pendiente-cotizacion');
    if (!boton) return;
    await actualizarEstadoCotizacionListado(boton);
});

// Maneja el evento click del control .item-cotizacion.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.item-cotizacion');
    if (!boton) return;
    await abrirDetalleCotizacion(boton.dataset.id);
});

// Maneja el evento click del control .btn-editar-cotizacion.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.btn-editar-cotizacion');
    if (!boton) return;

    const cotizacion = listadoGeneralCotizaciones.find(item =>
        Number(item.id_cotizacion) === Number(boton.dataset.id)
    );
    if (!cotizacion) {
        mostrarToast('error', 'Cotización no disponible', 'Actualice el listado e inténtelo nuevamente.');
        return;
    }

    await abrirEdicionCotizacion(cotizacion);
});

// Maneja el evento change del control .input-cantidad-item.
document.addEventListener('change', function (event) {
    const input = event.target.closest('.input-cantidad-item');
    if (!input) return;
    actualizarCantidadItemCotizacion(input);
});

// Permite buscar la placa con la tecla Enter.
document.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && event.target.matches('#inputPlacaCotizacion')) {
        event.preventDefault();
        buscarVehiculoCotizacion();
    }
});

// Abre el formulario con los datos de la cotización pendiente seleccionada.
document.addEventListener('hidden.bs.modal', function (event) {
    if (event.target.id !== 'modalNuevaCotizacion') return;
    if (!enviandoCotizacion) limpiarFormularioCotizacion();
    if (event.target.dataset.modalTemporal === 'true') event.target.remove();
});

// MÓDULO DE CLIENTES
// Administra el listado y los datos de clientes; el detalle también permite gestionar sus vehículos.
const REGEX_CORREO_CLIENTE = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
const REGEX_NOMBRE_CLIENTE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/;

btnMenuClientes.addEventListener('click', async function (event) {
    event.preventDefault();
    contenedorReactivo.innerHTML = '';
    const clone = templateContenedorClientes.cloneNode(true);
    fragmento.appendChild(clone);
    contenedorReactivo.appendChild(fragmento);
    paginaClientesListado = 1;
    sincronizarSelectorPorPagina('clientes', porPaginaClientesListado);
    busquedaClientesListadoActual = '';
    enlazarFiltrosClientes();
    await cargarClientes();
    listarClientes();
    cerrarMenuEnMovil();
});

/* ==========================================
   LISTAR Y BUSCAR CLIENTES
========================================== */

function obtenerClientesFiltrados() {
    const busqueda = busquedaClientesListadoActual.trim().toLowerCase();

    return listadoGeneralPersonas.filter(cliente => {
        const datosCliente = [
            cliente.documento,
            cliente.nombres,
            cliente.apellidos,
            cliente.telefono,
            cliente.correo
        ].join(' ').toLowerCase();

        return datosCliente.includes(busqueda);
    });
}

// Asignar texto solo si el elemento existe en la plantilla cargada.
function establecerTextoCliente(elemento, valor, selector) {
    if (!elemento) {
        console.error(`No se encontró el elemento de Clientes: ${selector}`);
        return;
    }

    elemento.textContent = valor === null || valor === undefined || valor === ''
        ? '—'
        : String(valor);
}

// Construir la fila de cliente desde su plantilla y asignar sus datos y acciones.
function crearFilaClienteListado(cliente) {
    const fila = templateFilaCliente.cloneNode(true);
    establecerTextoCliente(fila.querySelector('.id-cliente'), cliente.id_persona, '.id-cliente');
    establecerTextoCliente(fila.querySelector('.documento-cliente'), cliente.documento, '.documento-cliente');
    establecerTextoCliente(
        fila.querySelector('.nombre-cliente'),
        [cliente.nombres, cliente.apellidos].filter(Boolean).join(' '),
        '.nombre-cliente'
    );
    establecerTextoCliente(fila.querySelector('.telefono-cliente'), cliente.telefono, '.telefono-cliente');
    establecerTextoCliente(fila.querySelector('.correo-cliente'), cliente.correo, '.correo-cliente');
    fila.querySelector('.btn-ver-cliente').dataset.id = cliente.id_persona;
    fila.querySelector('.btn-editar-cliente').dataset.id = cliente.id_persona;

    return fila;
}

function listarClientes() {
    const tbodyClientes = document.querySelector('#contenedorTablaClientes');
    if (!tbodyClientes) return;

    const clientes = obtenerClientesFiltrados();
    const paginacion = renderizarListadoPaginado(
        clientes,
        paginaClientesListado,
        porPaginaClientesListado,
        tbodyClientes,
        crearFilaClienteListado
    );
    paginaClientesListado = paginacion.pagina;

    establecerTextoCliente(
        document.querySelector('#contadorClientes'),
        paginacion.totalRegistros,
        '#contadorClientes'
    );
    actualizarPaginacionListado(paginacion, {
        info: document.querySelector('#infoRangoClientes'),
        pagina: document.querySelector('#btnClientesPaginaNumero'),
        salto: document.querySelector('.input-ir-pagina-listado[data-vista="clientes"]'),
        anterior: document.querySelector('#btnClientesPaginaAnterior'),
        siguiente: document.querySelector('#btnClientesPaginaSiguiente')
    });

    if (paginacion.totalRegistros === 0) {
        const filaVacia = document.createElement('tr');
        filaVacia.innerHTML = '<td colspan="6" class="text-center py-4">No se encontraron clientes.</td>';
        tbodyClientes.appendChild(filaVacia);
    }
}

function enlazarFiltrosClientes() {
    const inputBuscar = document.querySelector('#inputBuscarCliente');
    const selectorPorPagina = document.querySelector('[data-vista="clientes"]');

    inputBuscar.addEventListener('input', function () {
        busquedaClientesListadoActual = this.value;
        paginaClientesListado = 1;
        listarClientes();
    });

    selectorPorPagina.addEventListener('change', function () {
        porPaginaClientesListado = Number(this.value) || 10;
        guardarPreferenciaPaginacion('clientes', porPaginaClientesListado);
        paginaClientesListado = 1;
        listarClientes();
    });

    enlazarBotonesPaginacion(
        document.querySelector('#btnClientesPaginaAnterior'),
        document.querySelector('#btnClientesPaginaSiguiente'),
        () => paginaClientesListado,
        pagina => { paginaClientesListado = pagina; },
        listarClientes
    );
}

/* ------------------------------------------
   MODALES Y FORMULARIOS DE CLIENTE
------------------------------------------ */

// Consultar una ruta local de datos externos y mostrar de forma común sus errores.
async function obtenerDatosConsultaFormulario(ruta, tituloError) {
    try {
        const respuesta = await axios.get(ruta);
        if (!respuesta.data?.ok) {
            throw new Error(respuesta.data?.mensaje || 'No se pudo completar la consulta.');
        }

        return respuesta.data.datos || {};
    } catch (error) {
        const mensaje = error.response?.data?.mensaje || error.message || 'No se pudo completar la consulta.';
        mostrarToast('error', tituloError, mensaje);
        return null;
    }
}

// Mostrar un modal de Bootstrap usando su instancia existente si la hay.
function abrirModalCliente(selector) {
    const modal = document.querySelector(selector);
    if (modal) bootstrap.Modal.getOrCreateInstance(modal).show();
}

// Cerrar un modal de Bootstrap usando su instancia existente si la hay.
function cerrarModalCliente(selector) {
    const modal = document.querySelector(selector);
    if (!modal) return;

    if (modal.contains(document.activeElement)) document.activeElement.blur();
    bootstrap.Modal.getOrCreateInstance(modal).hide();
}

// Vaciar el formulario de alta y restaurar sus campos iniciales.
function limpiarFormularioNuevoCliente() {
    document.querySelector('#formNuevoCliente').reset();
    document.querySelector('#selectTipoDocumentoCliente').value = 'DNI';
    ultimoDocumentoConsultado = '';
    actualizarCamposNuevoCliente();
}

// Consultar nuestro backend con DNI o RUC y llenar los campos del formulario de cliente.
// El backend valida el documento, consulta APIsPERU y devuelve una respuesta normalizada.
async function consultarDatosClientePorDocumento(tipoDocumento, documento) {
    const tipo = String(tipoDocumento || '').trim().toUpperCase();
    const numero = String(documento || '').trim();
    const longitudEsperada = tipo === 'DNI' ? 8 : tipo === 'RUC' ? 11 : 0;
    const claveConsulta = `${tipo}:${numero}`;

    if (!longitudEsperada || !new RegExp(`^\\d{${longitudEsperada}}$`).test(numero) ||
        claveConsulta === ultimoDocumentoConsultado || claveConsulta === documentoConsultaEnCurso) return;

    documentoConsultaEnCurso = claveConsulta;

    try {
        const datos = await obtenerDatosConsultaFormulario(
            `/api/consultarDocumento/${encodeURIComponent(tipo)}/${encodeURIComponent(numero)}`,
            'No se pudo consultar el documento'
        );
        if (!datos) return;

        // No aplicar una respuesta antigua si cambió el documento o su tipo mientras se consultaba.
        if (document.querySelector('#inputDocumentoCliente').value.trim() !== numero ||
            document.querySelector('#selectTipoDocumentoCliente').value !== tipo) return;

        if (tipo === 'DNI') {
            const nombres = String(datos.nombres || '').trim();
            const apellidos = String(datos.apellidos || '').trim();

            if (!nombres || !apellidos) {
                mostrarToast('error', 'No se pudo consultar el documento', 'La consulta no devolvió nombres y apellidos completos.');
                return;
            }

            document.querySelector('#inputNombresCliente').value = nombres;
            document.querySelector('#inputApellidosCliente').value = apellidos;
        } else {
            const razonSocial = String(datos.razon_social || '').trim();
            if (!razonSocial) {
                mostrarToast('error', 'No se pudo consultar el documento', 'La consulta no devolvió la razón social.');
                return;
            }

            document.querySelector('#inputRazonSocialCliente').value = razonSocial;
            document.querySelector('#inputDireccionCliente').value = String(datos.direccion || '').trim();
        }

        ultimoDocumentoConsultado = claveConsulta;
    } finally {
        if (documentoConsultaEnCurso === claveConsulta) documentoConsultaEnCurso = '';
    }
}

// Consultar una placa completa y llenar los datos devueltos para el formulario de vehículo.
async function consultarDatosVehiculoPorPlaca(valorPlaca) {
    const placa = String(valorPlaca || '').trim().toUpperCase().replace(/[\s-]/g, '');
    const modoFormulario = document.querySelector('#inputModoVehiculo').value;

    if (modoFormulario !== 'crear' || !/^[A-Z0-9]{6}$/.test(placa) ||
        placa === ultimaPlacaConsultada || placa === placaConsultaEnCurso) return;

    placaConsultaEnCurso = placa;

    try {
        const datos = await obtenerDatosConsultaFormulario(
            `/api/consultarVehiculoExterno/${encodeURIComponent(placa)}`,
            'No se pudo consultar la placa'
        );
        if (!datos) return;

        const placaActual = document.querySelector('#inputPlacaVehiculo').value
            .trim()
            .toUpperCase()
            .replace(/[\s-]/g, '');
        if (placaActual !== placa || document.querySelector('#inputModoVehiculo').value !== 'crear') return;

        document.querySelector('#inputMarcaVehiculo').value = String(datos.marca || '').trim();
        document.querySelector('#inputModeloVehiculo').value = String(datos.modelo || '').trim();
        document.querySelector('#inputAnioVehiculo').value = String(datos.anio || '').trim();
        document.querySelector('#inputColorVehiculo').value = String(datos.color || '').trim();
        document.querySelector('#inputVinVehiculo').value = String(datos.vin || datos.serie || '').trim();
        document.querySelector('#inputNumeroMotorVehiculo').value = String(datos.motor || '').trim();
        document.querySelector('#inputNumeroChasisVehiculo').value = String(datos.serie || datos.vin || '').trim();
        ultimaPlacaConsultada = placa;
    } finally {
        if (placaConsultaEnCurso === placa) placaConsultaEnCurso = '';
    }
}

// Generar el correo predeterminado siguiendo el formato del respaldo.
function generarCorreoCliente(documento) {
    const usuarioCorreo = String(documento || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9.-]/g, '')
        .replace(/^[.-]+|[.-]+$/g, '');

    return usuarioCorreo ? `${usuarioCorreo}@innova.com` : '';
}

// Comprobar los campos y reglas del formulario antes de enviar los datos del cliente a la API.
function validarCamposCliente(nombre, correo, esRuc, apellidos = '', telefono = '', telefonoObligatorio = false) {
    const nombreLimpio = String(nombre || '').trim();
    const apellidosLimpios = String(apellidos || '').trim();
    const correoLimpio = String(correo || '').trim();
    const telefonoLimpio = String(telefono || '').trim();
    const digitosTelefono = telefonoLimpio.replace(/\D/g, '');

    if (nombreLimpio.length < 2 || (!esRuc && !REGEX_NOMBRE_CLIENTE.test(nombreLimpio))) {
        throw new Error(esRuc
            ? 'La razón social debe tener al menos 2 caracteres.'
            : 'Ingrese un nombre válido de al menos 2 caracteres.');
    }
    if (!esRuc && (apellidosLimpios.length < 2 || !REGEX_NOMBRE_CLIENTE.test(apellidosLimpios))) {
        throw new Error('Ingrese apellidos válidos de al menos 2 caracteres.');
    }
    if (correoLimpio && !REGEX_CORREO_CLIENTE.test(correoLimpio)) {
        throw new Error('Ingrese un correo electrónico con formato válido.');
    }
    if (telefonoObligatorio && !telefonoLimpio) {
        throw new Error('Ingrese un teléfono de contacto.');
    }
    if (telefonoLimpio && (!/^[+0-9()\s-]+$/.test(telefonoLimpio) || digitosTelefono.length < 7 || digitosTelefono.length > 15)) {
        throw new Error('El teléfono debe tener entre 7 y 15 dígitos.');
    }
}

// Mostrar campos de persona natural o razón social según el documento.
function actualizarCamposNuevoCliente() {
    const esRuc = document.querySelector('#selectTipoDocumentoCliente').value === 'RUC';
    document.querySelector('#camposClienteNatural').classList.toggle('d-none', esRuc);
    document.querySelector('#camposClienteJuridica').classList.toggle('d-none', !esRuc);
    document.querySelector('#inputNombresCliente').required = !esRuc;
    document.querySelector('#inputApellidosCliente').required = !esRuc;
    document.querySelector('#inputRazonSocialCliente').required = esRuc;

    const tipoDocumento = document.querySelector('#selectTipoDocumentoCliente').value;
    const documento = document.querySelector('#inputDocumentoCliente');
    documento.maxLength = tipoDocumento === 'DNI' ? 8 : tipoDocumento === 'RUC' ? 11 : 20;
    documento.inputMode = ['DNI', 'RUC'].includes(tipoDocumento) ? 'numeric' : 'text';
    document.querySelector('#labelDocumentoCliente').innerHTML = esRuc
        ? '<i class="bi bi-card-text"></i> RUC (11 dígitos)'
        : '<i class="bi bi-card-text"></i> Documento';
}

// Validar campos del cliente y construir el cuerpo esperado por la API.
function obtenerDatosFormularioNuevoCliente() {
    const tipoDocumento = document.querySelector('#selectTipoDocumentoCliente').value;
    const esRuc = tipoDocumento === 'RUC';
    const documento = document.querySelector('#inputDocumentoCliente').value.trim();
    const nombres = esRuc
        ? document.querySelector('#inputRazonSocialCliente').value.trim()
        : document.querySelector('#inputNombresCliente').value.trim();
    const apellidos = esRuc
        ? null
        : document.querySelector('#inputApellidosCliente').value.trim();
    const telefono = document.querySelector('#inputTelefonoCliente').value.trim();
    const correo = generarCorreoCliente(documento);

    if (!documento || !nombres || !telefono || (!esRuc && !apellidos)) {
        throw new Error(esRuc
            ? 'Complete el RUC y la razón social.'
            : 'Complete el documento, nombres y apellidos.');
    }

    if ((tipoDocumento === 'DNI' && !/^\d{8}$/.test(documento)) ||
        (esRuc && !/^\d{11}$/.test(documento))) {
        throw new Error(esRuc
            ? 'El RUC debe contener exactamente 11 dígitos.'
            : 'El DNI debe contener exactamente 8 dígitos.');
    }
    validarCamposCliente(nombres, correo, esRuc, apellidos, telefono, true);

    return {
        tipo_persona: esRuc ? 'JURIDICA' : 'NATURAL',
        tipo_documento: tipoDocumento,
        documento,
        nombres,
        apellidos,
        correo,
        password: 'innova123',
        direccion: document.querySelector('#inputDireccionCliente').value.trim() || null,
        telefono
    };
}

// Abrir el formulario de edición con los datos actuales del cliente.
function abrirEdicionCliente(cliente) {
    const tipoDocumento = cliente.tipo_documento || 'DNI';
    document.querySelector('#formEditarCliente').reset();
    document.querySelector('#inputIdClienteEditar').value = cliente.id_persona;
    document.querySelector('#selectTipoDocumentoEditarCliente').value = tipoDocumento;
    document.querySelector('#inputDocumentoEditarCliente').value = cliente.documento || '';
    document.querySelector('#inputNombresEditarCliente').value = tipoDocumento === 'RUC' ? '' : (cliente.nombres || '');
    document.querySelector('#inputApellidosEditarCliente').value = tipoDocumento === 'RUC' ? '' : (cliente.apellidos || '');
    document.querySelector('#inputRazonSocialEditarCliente').value = tipoDocumento === 'RUC' ? (cliente.nombres || '') : '';
    document.querySelector('#inputCorreoEditarCliente').value = cliente.correo || '';
    document.querySelector('#inputTelefonoEditarCliente').value = cliente.telefono || '';
    document.querySelector('#inputDireccionEditarCliente').value = cliente.direccion || '';
    actualizarCamposEdicionCliente();
    abrirModalCliente('#modalEditarCliente');
}

// Alternar campos naturales o jurídicos en el formulario de edición.
function actualizarCamposEdicionCliente() {
    const esRuc = document.querySelector('#selectTipoDocumentoEditarCliente').value === 'RUC';
    document.querySelector('#editarCamposClienteNatural').classList.toggle('d-none', esRuc);
    document.querySelector('#editarCamposClienteJuridica').classList.toggle('d-none', !esRuc);
    document.querySelector('#inputNombresEditarCliente').required = !esRuc;
    document.querySelector('#inputApellidosEditarCliente').required = !esRuc;
    document.querySelector('#inputRazonSocialEditarCliente').required = esRuc;
    const tipoDocumento = document.querySelector('#selectTipoDocumentoEditarCliente').value;
    document.querySelector('#inputDocumentoEditarCliente').maxLength =
        tipoDocumento === 'DNI' ? 8 : tipoDocumento === 'RUC' ? 11 : 20;
}

// Leer y validar la información del formulario de edición.
function obtenerDatosFormularioEditarCliente() {
    const tipoDocumento = document.querySelector('#selectTipoDocumentoEditarCliente').value;
    const esRuc = tipoDocumento === 'RUC';
    const documento = document.querySelector('#inputDocumentoEditarCliente').value.trim();
    const nombres = esRuc
        ? document.querySelector('#inputRazonSocialEditarCliente').value.trim()
        : document.querySelector('#inputNombresEditarCliente').value.trim();
    const apellidos = esRuc
        ? null
        : document.querySelector('#inputApellidosEditarCliente').value.trim();
    const correo = document.querySelector('#inputCorreoEditarCliente').value.trim();
    const telefono = document.querySelector('#inputTelefonoEditarCliente').value.trim();

    if (!documento || !nombres || (!esRuc && !apellidos)) {
        throw new Error('Complete los datos obligatorios del cliente.');
    }
    if ((tipoDocumento === 'DNI' && !/^\d{8}$/.test(documento)) ||
        (esRuc && !/^\d{11}$/.test(documento))) {
        throw new Error(esRuc
            ? 'El RUC debe contener exactamente 11 dígitos.'
            : 'El DNI debe contener exactamente 8 dígitos.');
    }
    validarCamposCliente(nombres, correo, esRuc, apellidos, telefono);

    return {
        tipo_persona: esRuc ? 'JURIDICA' : 'NATURAL',
        tipo_documento: tipoDocumento,
        documento,
        nombres,
        apellidos,
        correo: correo || null,
        telefono: telefono || null,
        direccion: document.querySelector('#inputDireccionEditarCliente').value.trim() || null
    };
}

/* ------------------------------------------
   DETALLE Y VEHÍCULOS DEL CLIENTE
------------------------------------------ */
// Este submódulo consulta la flota del cliente activo y permite crear, editar o quitar vehículos.

// Consultar los vehículos asociados a la persona seleccionada.
async function cargarVehiculosCliente(idPersona) {
    const response = await axios.get(`/api/listarVehiculosPorPersona/${idPersona}`);
    if (!response.data.ok) {
        throw new Error(response.data.mensaje || 'No se pudieron cargar los vehículos.');
    }
    vehiculosClienteActual = response.data.vehiculos || [];
}

// Renderizar los vehículos de la persona activa en la tabla del modal.
function listarVehiculosCliente() {
    const tbodyVehiculosCliente = document.querySelector('#contenedorVehiculosCliente');
    if (!tbodyVehiculosCliente) return;

    const mensajeVacio = document.querySelector('#contenedorVacioVehiculosCliente');
    tbodyVehiculosCliente.innerHTML = '';
    establecerTextoCliente(
        document.querySelector('#contadorVehiculosCliente'),
        vehiculosClienteActual.length,
        '#contadorVehiculosCliente'
    );
    if (mensajeVacio) mensajeVacio.classList.toggle('d-none', vehiculosClienteActual.length > 0);

    const filas = document.createDocumentFragment();
    vehiculosClienteActual.forEach(vehiculo => {
        const fila = templateFilaVehiculoCliente.cloneNode(true);
        establecerTextoCliente(fila.querySelector('.placa-vehiculo'), vehiculo.placa, '.placa-vehiculo');
        establecerTextoCliente(
            fila.querySelector('.marca-modelo-vehiculo'),
            [vehiculo.marca, vehiculo.modelo].filter(Boolean).join(' '),
            '.marca-modelo-vehiculo'
        );
        establecerTextoCliente(fila.querySelector('.anio-vehiculo'), vehiculo.anio, '.anio-vehiculo');
        establecerTextoCliente(fila.querySelector('.color-vehiculo'), vehiculo.color, '.color-vehiculo');
        fila.querySelector('.btn-editar-vehiculo').dataset.id = vehiculo.id_vehiculo;
        fila.querySelector('.btn-eliminar-vehiculo').dataset.id = vehiculo.id_vehiculo;
        filas.appendChild(fila);
    });

    tbodyVehiculosCliente.appendChild(filas);
}

// Rellenar los datos personales y abrir el detalle del cliente.
async function abrirDetalleCliente(cliente) {
    clienteActual = cliente;
    document.querySelector('#inputIdClienteVer').value = cliente.id_persona;
    establecerTextoCliente(document.querySelector('#verClienteDocumento'), cliente.documento, '#verClienteDocumento');
    establecerTextoCliente(
        document.querySelector('#verClienteNombre'),
        [cliente.nombres, cliente.apellidos].filter(Boolean).join(' '),
        '#verClienteNombre'
    );
    establecerTextoCliente(document.querySelector('#verClienteTelefono'), cliente.telefono, '#verClienteTelefono');
    establecerTextoCliente(document.querySelector('#verClienteCorreo'), cliente.correo, '#verClienteCorreo');
    establecerTextoCliente(document.querySelector('#verClienteDireccion'), cliente.direccion, '#verClienteDireccion');
    limpiarFormularioVehiculoCliente();
    mostrarFormularioVehiculoCliente(false);

    await cargarVehiculosCliente(cliente.id_persona);
    listarVehiculosCliente();
    abrirModalCliente('#modalVerCliente');
}

// Mostrar u ocultar el formulario de vehículo integrado al detalle.
function mostrarFormularioVehiculoCliente(mostrar, modo = 'crear') {
    const formulario = document.querySelector('#formularioVehiculoCliente');
    const botonAgregar = document.querySelector('#btnAgregarVehiculoCliente');
    const botonGuardar = document.querySelector('#btnGuardarVehiculo');
    const titulo = document.querySelector('#tituloFormularioVehiculoCliente');

    formulario.classList.toggle('d-none', !mostrar);
    botonAgregar.classList.toggle('d-none', mostrar);
    botonGuardar.innerHTML = modo === 'editar'
        ? '<i class="bi bi-check-circle"></i> Guardar cambios'
        : '<i class="bi bi-check-circle"></i> Guardar vehículo';
    titulo.textContent = modo === 'editar' ? 'EDITAR VEHÍCULO' : 'NUEVO VEHÍCULO';
}

// Limpiar el formulario embebido y reiniciar su modo.
function limpiarFormularioVehiculoCliente() {
    document.querySelector('#formNuevoVehiculo').reset();
    document.querySelector('#inputIdClienteVehiculo').value = clienteActual?.id_persona || '';
    document.querySelector('#inputModoVehiculo').value = 'crear';
    document.querySelector('#inputIdVehiculoEditar').value = '';
    ultimaPlacaConsultada = '';
}

// Preparar formulario de alta o edición con el vehículo seleccionado.
function abrirFormularioVehiculo(vehiculo = null) {
    limpiarFormularioVehiculoCliente();
    if (vehiculo) {
        document.querySelector('#inputModoVehiculo').value = 'editar';
        document.querySelector('#inputIdVehiculoEditar').value = vehiculo.id_vehiculo;
        document.querySelector('#inputPlacaVehiculo').value = vehiculo.placa || '';
        document.querySelector('#inputVinVehiculo').value = vehiculo.vin || '';
        document.querySelector('#inputMarcaVehiculo').value = vehiculo.marca || '';
        document.querySelector('#inputModeloVehiculo').value = vehiculo.modelo || '';
        document.querySelector('#inputAnioVehiculo').value = vehiculo.anio || '';
        document.querySelector('#inputColorVehiculo').value = vehiculo.color || '';
        document.querySelector('#inputNumeroMotorVehiculo').value = vehiculo.numero_motor || '';
        document.querySelector('#inputNumeroChasisVehiculo').value = vehiculo.numero_chasis || '';
        document.querySelector('#inputObservacionesVehiculo').value = vehiculo.observaciones || '';
    }
    mostrarFormularioVehiculoCliente(true, vehiculo ? 'editar' : 'crear');
}

// Armar el objeto que reciben las rutas de vehículos.
function obtenerDatosFormularioVehiculo() {
    const formulario = document.querySelector('#formNuevoVehiculo');
    const campoAnio = document.querySelector('#inputAnioVehiculo');
    campoAnio.max = new Date().getFullYear() + 1;

    if (!formulario.reportValidity()) return null;

    return {
        id_persona: clienteActual.id_persona,
        placa: document.querySelector('#inputPlacaVehiculo').value.trim().toUpperCase(),
        vin: document.querySelector('#inputVinVehiculo').value.trim() || null,
        marca: document.querySelector('#inputMarcaVehiculo').value.trim() || null,
        modelo: document.querySelector('#inputModeloVehiculo').value.trim() || null,
        anio: document.querySelector('#inputAnioVehiculo').value || null,
        color: document.querySelector('#inputColorVehiculo').value.trim() || null,
        numero_motor: document.querySelector('#inputNumeroMotorVehiculo').value.trim() || null,
        numero_chasis: document.querySelector('#inputNumeroChasisVehiculo').value.trim() || null,
        observaciones: document.querySelector('#inputObservacionesVehiculo').value.trim() || null
    };
}

// Validar los datos del vehículo y evitar placas o VIN duplicados.
async function validarFormularioVehiculo(datos, idVehiculoActual = null) {
    const camposRequeridos = [
        ['id_persona', 'Selecciona un cliente para el vehículo.'],
        ['placa', 'Ingresa la placa del vehículo.'],
        ['vin', 'Ingresa el VIN del vehículo.'],
        ['marca', 'Ingresa la marca del vehículo.'],
        ['modelo', 'Ingresa el modelo del vehículo.'],
        ['anio', 'Ingresa el año del vehículo.'],
        ['color', 'Ingresa el color del vehículo.'],
        ['numero_motor', 'Ingresa el número de motor.'],
        ['numero_chasis', 'Ingresa el número de chasis.']
    ];

    for (const [campo, mensaje] of camposRequeridos) {
        if (!datos[campo]) {
            mostrarToast('advertencia', 'Datos incompletos', mensaje);
            return false;
        }
    }

    const anio = Number(datos.anio);
    const anioMaximo = new Date().getFullYear() + 1;
    if (!Number.isInteger(anio) || anio < 1900 || anio > anioMaximo) {
        mostrarToast('advertencia', 'Año no válido', `El año debe estar entre 1900 y ${anioMaximo}.`);
        return false;
    }

    if (!/^[A-Z0-9-]{5,10}$/.test(datos.placa)) {
        mostrarToast('advertencia', 'Placa no válida', 'La placa debe tener entre 5 y 10 caracteres: letras, números o guiones.');
        return false;
    }

    const response = await axios.get('/api/listarVehiculos');
    if (!response.data.ok) {
        throw new Error(response.data.mensaje || 'No se pudieron validar los datos del vehículo.');
    }

    const vehiculos = response.data.vehiculos || [];
    const placaNormalizada = datos.placa.trim().toUpperCase();
    const vinNormalizado = datos.vin.trim().toUpperCase();
    const vehiculoDuplicado = vehiculos.find(vehiculo => {
        if (Number(vehiculo.id_vehiculo) === Number(idVehiculoActual)) return false;

        const placaDuplicada = (vehiculo.placa || '').trim().toUpperCase() === placaNormalizada;
        const vinDuplicado = (vehiculo.vin || '').trim().toUpperCase() === vinNormalizado;
        return placaDuplicada || vinDuplicado;
    });

    if (vehiculoDuplicado) {
        const placaDuplicada = (vehiculoDuplicado.placa || '').trim().toUpperCase() === placaNormalizada;
        mostrarToast(
            'advertencia',
            'Vehículo duplicado',
            placaDuplicada ? 'Ya existe un vehículo registrado con esa placa.' : 'Ya existe un vehículo registrado con ese VIN.'
        );
        return false;
    }

    return true;
}

// Recargar personas y vehículos después de una operación del módulo.
async function actualizarListadoClientes() {
    await cargarClientes();
    listarClientes();

    if (clienteActual) {
        clienteActual = listadoGeneralPersonas.find(persona =>
            Number(persona.id_persona) === Number(clienteActual.id_persona)
        ) || clienteActual;
        await cargarVehiculosCliente(clienteActual.id_persona);
        listarVehiculosCliente();
    }
}

/* ------------------------------------------
   EVENTOS DE CLIENTES Y VEHÍCULOS
------------------------------------------ */

// Abrir el formulario de alta de cliente.
document.addEventListener('click', function (event) {
    if (!event.target.closest('#btnNuevoCliente')) return;
    limpiarFormularioNuevoCliente();
    abrirModalCliente('#modalNuevoCliente');
});

// Cambiar la estructura del formulario según el tipo de documento.
document.addEventListener('change', function (event) {
    if (event.target.closest('#selectTipoDocumentoCliente')) {
        ultimoDocumentoConsultado = '';
        actualizarCamposNuevoCliente();
    }
    if (event.target.closest('#selectTipoDocumentoEditarCliente')) actualizarCamposEdicionCliente();
});

// Consultar automáticamente al completar el DNI o RUC según el tipo de documento elegido.
document.addEventListener('input', function (event) {
    if (!event.target.matches('#inputDocumentoCliente')) return;

    ultimoDocumentoConsultado = '';
    const tipo = document.querySelector('#selectTipoDocumentoCliente').value;
    const longitudEsperada = tipo === 'DNI' ? 8 : tipo === 'RUC' ? 11 : 0;
    const documento = event.target.value.trim();

    if (longitudEsperada && new RegExp(`^\\d{${longitudEsperada}}$`).test(documento)) {
        consultarDatosClientePorDocumento(tipo, documento);
    }
});

// Consultar automáticamente al completar la placa en el formulario de alta de vehículo.
document.addEventListener('input', function (event) {
    if (!event.target.matches('#inputPlacaVehiculo')) return;

    ultimaPlacaConsultada = '';
    if (document.querySelector('#inputModoVehiculo').value !== 'crear') return;

    const placa = event.target.value.trim().toUpperCase().replace(/[\s-]/g, '');
    if (/^[A-Z0-9]{6}$/.test(placa)) consultarDatosVehiculoPorPlaca(placa);
});

// Crear persona usando la ruta existente del backend.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnGuardarCliente');
    if (!boton || boton.disabled) return;

    try {
        const datos = obtenerDatosFormularioNuevoCliente();
        boton.disabled = true;
        const response = await axios.post('/api/registrarPersona', datos);
        if (!response.data.ok) throw new Error(response.data.mensaje || 'No se pudo guardar el cliente.');

        await actualizarListadoClientes();
        cerrarModalCliente('#modalNuevoCliente');
        mostrarToast('exito', 'Cliente registrado', response.data.mensaje || 'El cliente se guardó correctamente.');
    } catch (error) {
        mostrarToast('error', 'No se pudo guardar el cliente', error.response?.data?.mensaje || error.message || 'Ocurrió un error al guardar los datos.');
    } finally {
        boton.disabled = false;
    }
});

// Abrir la edición del cliente elegido desde la tabla.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('.btn-editar-cliente');
    if (!boton) return;
    const cliente = listadoGeneralPersonas.find(persona =>
        Number(persona.id_persona) === Number(boton.dataset.id)
    );
    if (cliente) abrirEdicionCliente(cliente);
});

// Guardar los cambios del cliente en el backend.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnActualizarCliente');
    if (!boton || boton.disabled) return;

    try {
        const idCliente = document.querySelector('#inputIdClienteEditar').value;
        const datos = obtenerDatosFormularioEditarCliente();
        boton.disabled = true;
        const response = await axios.put(`/api/editarPersonaCompleta/${idCliente}`, datos);
        if (!response.data.ok) throw new Error(response.data.mensaje || 'No se pudo actualizar el cliente.');

        await actualizarListadoClientes();
        cerrarModalCliente('#modalEditarCliente');
        mostrarToast('exito', 'Cliente actualizado', response.data.mensaje || 'Los datos se guardaron correctamente.');
    } catch (error) {
        mostrarToast('error', 'No se pudo actualizar el cliente', error.response?.data?.mensaje || error.message || 'Ocurrió un error al guardar los cambios.');
    } finally {
        boton.disabled = false;
    }
});

// Abrir detalle y cargar vehículos del cliente seleccionado.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.btn-ver-cliente');
    if (!boton) return;
    const cliente = listadoGeneralPersonas.find(persona =>
        Number(persona.id_persona) === Number(boton.dataset.id)
    );
    if (!cliente) return;

    try {
        await abrirDetalleCliente(cliente);
    } catch (error) {
        mostrarToast('error', 'No se pudo cargar el cliente', error.response?.data?.mensaje || error.message || 'Ocurrió un error al cargar sus datos.');
    }
});

// Mostrar el formulario de alta de vehículo dentro del detalle.
document.addEventListener('click', function (event) {
    if (!event.target.closest('#btnAgregarVehiculoCliente')) return;
    if (!clienteActual) return;
    abrirFormularioVehiculo();
});

// Cancelar edición o alta y volver al detalle de vehículos.
document.addEventListener('click', function (event) {
    if (!event.target.closest('#btnCancelarFormularioVehiculo')) return;
    limpiarFormularioVehiculoCliente();
    mostrarFormularioVehiculoCliente(false);
});

// Cargar un vehículo en el formulario para editarlo.
document.addEventListener('click', function (event) {
    const boton = event.target.closest('.btn-editar-vehiculo');
    if (!boton) return;
    const vehiculo = vehiculosClienteActual.find(item =>
        Number(item.id_vehiculo) === Number(boton.dataset.id)
    );
    if (vehiculo) abrirFormularioVehiculo(vehiculo);
});

// Crear o actualizar el vehículo según el modo del formulario.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('#btnGuardarVehiculo');
    if (!boton || boton.disabled || !clienteActual) return;
    const datos = obtenerDatosFormularioVehiculo();
    if (!datos) return;

    const modo = document.querySelector('#inputModoVehiculo').value;
    const idVehiculo = document.querySelector('#inputIdVehiculoEditar').value;
    boton.disabled = true;

    try {
        const formularioValido = await validarFormularioVehiculo(
            datos,
            modo === 'editar' ? idVehiculo : null
        );
        if (!formularioValido) return;

        const response = modo === 'editar'
            ? await axios.put(`/api/editarVehiculo/${idVehiculo}`, datos)
            : await axios.post('/api/registrarVehiculo', datos);
        if (!response.data.ok) throw new Error(response.data.mensaje || 'No se pudo guardar el vehículo.');

        await cargarVehiculosCliente(clienteActual.id_persona);
        listarVehiculosCliente();
        limpiarFormularioVehiculoCliente();
        mostrarFormularioVehiculoCliente(false);
        mostrarToast('exito', 'Vehículo guardado', response.data.mensaje || 'El vehículo se guardó correctamente.');
    } catch (error) {
        mostrarToast('error', 'No se pudo guardar el vehículo', error.response?.data?.mensaje || error.message || 'Ocurrió un error al guardar los datos.');
    } finally {
        boton.disabled = false;
    }
});

// Eliminar el vehículo seleccionado si el backend permite hacerlo.
document.addEventListener('click', async function (event) {
    const boton = event.target.closest('.btn-eliminar-vehiculo');
    if (!boton) return;

    const confirmar = await confirmarAccionModal({
        titulo: 'Eliminar vehículo',
        mensaje: '¿Deseas eliminar este vehículo?',
        textoConfirmar: 'Eliminar',
        peligro: true
    });
    if (!confirmar) return;

    try {
        const response = await axios.delete(`/api/eliminarVehiculo/${boton.dataset.id}`);
        if (!response.data.ok) throw new Error(response.data.mensaje || 'No se pudo eliminar el vehículo.');
        await cargarVehiculosCliente(clienteActual.id_persona);
        listarVehiculosCliente();
        mostrarToast('exito', 'Vehículo eliminado', response.data.mensaje || 'El vehículo se eliminó correctamente.');
    } catch (error) {
        mostrarToast('error', 'No se pudo eliminar el vehículo', error.response?.data?.mensaje || error.message || 'Ocurrió un error al eliminarlo.');
    }
});

// Limpiar el estado temporal cuando se cierra el detalle del cliente.
document.querySelector('#modalVerCliente').addEventListener('hidden.bs.modal', function () {
    limpiarFormularioVehiculoCliente();
    mostrarFormularioVehiculoCliente(false);
    clienteActual = null;
    vehiculosClienteActual = [];
});

// Retirar el foco antes de ocultar el modal de edición para no dejarlo dentro de aria-hidden.
const modalEditarCliente = document.querySelector('#modalEditarCliente');
modalEditarCliente.addEventListener('hide.bs.modal', function () {
    if (modalEditarCliente.contains(document.activeElement)) document.activeElement.blur();
});

// Abrir y cerrar el menú lateral.
const btnMenuLateral = document.querySelector('#menuBtn');
const btnFondoMenu = document.querySelector('#menuBackdrop');

if (btnMenuLateral) {
    btnMenuLateral.addEventListener('click', function () {
        const menuLateral = document.querySelector('#sideMenu');
        const cuerpoAdministrador = document.querySelector('#bodyAdministrador');
        const menuExpandido = menuLateral.classList.toggle('menu-expandido');

        menuLateral.classList.toggle('menu-colapsado', !menuExpandido);
        cuerpoAdministrador.classList.toggle('body-expandido', menuExpandido);
        document.body.classList.toggle(
            'menu-movil-abierto',
            menuExpandido && window.matchMedia('(max-width: 767.98px)').matches
        );

        btnMenuLateral.setAttribute('aria-expanded', String(menuExpandido));
        btnMenuLateral.setAttribute('aria-label', menuExpandido ? 'Cerrar menú' : 'Abrir menú');
    });
}

if (btnFondoMenu) {
    btnFondoMenu.addEventListener('click', cerrarMenuLateral);
}

function cerrarMenuEnMovil() {
    if (window.matchMedia('(max-width: 767.98px)').matches) {
        cerrarMenuLateral();
    }
}

function cerrarMenuLateral() {
    const menuLateral = document.querySelector('#sideMenu');
    const cuerpoAdministrador = document.querySelector('#bodyAdministrador');

    if (menuLateral) {
        menuLateral.classList.remove('menu-expandido');
        menuLateral.classList.add('menu-colapsado');
    }

    if (cuerpoAdministrador) {
        cuerpoAdministrador.classList.remove('body-expandido');
    }

    document.body.classList.remove('menu-movil-abierto');

    if (btnMenuLateral) {
        btnMenuLateral.setAttribute('aria-expanded', 'false');
        btnMenuLateral.setAttribute('aria-label', 'Abrir menú');
    }
}
