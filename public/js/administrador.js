document.addEventListener('DOMContentLoaded', async () => {
    await cargarClientes();
    /* await cargarMensajes(); */
    inicializarToastCerrar();
    mostrarDashboard()

    /* setInterval(cargarPersonas, 5000); //aca podemos hacer polling cada 5Segundos*/
});

// Creación de fragmento para optimizar manipulaciones del DOM
const fragmento = document.createDocumentFragment();

/* Invocamos a los botones */
let btnMenuClientes = document.querySelector('#btnMenuClientes');
let btnMenuVehiculos = document.querySelector('#btnMenuVehiculos');
let btnMenulogistica = document.querySelector('#btnMenulogistica');
let btnMenuOperaciones = document.querySelector('#btnMenuOperaciones');
let btnMenuVentas = document.querySelector('#btnMenuVentas');
let btnMenuReportes = document.querySelector('#btnMenuReportes');
let btnMenuConfiguracion = document.querySelector('#btnMenuConfiguracion');
let btnMenuCerrar = document.querySelector('#btnMenuCerrar');

// Capturar referencia al contenedor principal de renderizado
let contenedorReactivo = document.querySelector('#contenedorReactivo');

// Capturar los templates de las secciones
const templateContenedorClientes = document.querySelector('#templateContenedorClientes').content;
const templateVehiculos = document.querySelector('#templateVehiculos').content;
/* const templateAlbum = document.querySelector('#templateAlbum').content;
const templateNotificacion = document.querySelector('#templateNotificacion').content;
const templateConfiguracion = document.querySelector('#templateConfiguracion').content; */
const templateContenedorCerrar = document.querySelector('#templateContenedorCerrar').content;


/* Variables globales */
let listadoGeneralClientes = [];
let listadoGeneralVehiculos = [];
let listadoVehiculosPersona = [];
/* ================================================= CONSULTA DE APIs Y CARGA DE ARREGLOS GLOBALES */
async function cargarClientes() {
    try {

        const response = await axios.get("/api/listarPersonas");
        listadoGeneralClientes = [...response.data];

    } catch (error) {

        console.error(error);
    }
}

async function cargarVehiculosPersona(idPersona) {
    const res = await axios.get('/api/vehiculosPersona/' + idPersona);

    if (!res.data.ok) {
        throw new Error(res.data.mensaje || 'No se pudieron cargar los vehículos de la persona');
    }

    listadoVehiculosPersona = [...res.data.vehiculos];
}

/* ================================================================EVENTOS PARA BOTONES DEL MENU */

btnMenuInicio.addEventListener('click', mostrarDashboard);

btnMenuClientes.addEventListener('click', function(){
    contenedorReactivo.innerHTML = "";
    const clone = templateContenedorClientes.cloneNode(true);
    fragmento.appendChild(clone);
    contenedorReactivo.appendChild(fragmento);
    listarClientes();
});

async function mostrarDashboard() {

    // Limpiar contenedor principal
    contenedorReactivo.innerHTML = '';

    // Obtener template
    const template = document.querySelector('#templateDashboard');

    if (!template) {
        console.error('No existe templateDashboard');
        return;
    }

    // Clonar contenido
    const clone = template.content.cloneNode(true);

    // Renderizar
    contenedorReactivo.appendChild(clone);

    // Consultar datos reales
    /* await cargarDashboard(); */
}

function listarClientes() {
    let contenedorTablaCliente = document.querySelector('#contenedorTablaCliente');
    const templateTablaClientes = document.querySelector('#templateTablaClientes').content;
    contenedorTablaCliente.innerHTML = "";

    listadoGeneralClientes.forEach(persona => {
        templateTablaClientes.querySelector('.id-persona').textContent = persona.id_persona;
        templateTablaClientes.querySelector('.documento-persona').textContent = persona.documento;
        templateTablaClientes.querySelector('.nombres-persona').textContent = persona.nombres;
        templateTablaClientes.querySelector('.telefono-persona').textContent = persona.telefono;
        /* if (persona.estado == 'activo') {
            templateTablaClientes.querySelector('#contenedorEstadoListar').innerHTML = innerHTML = `<span class="rounded bg-success p-1 text-white">Activo</span>`;
        }
        if (persona.estado == 'inactivo') {
            templateTablaClientes.querySelector('#contenedorEstadoListar').innerHTML = innerHTML = `<span class="rounded bg-danger p-1 text-white">Inactivo</span>`;
        } */
        templateTablaClientes.querySelector('#verVehiculo').dataset.id = persona.id_persona;
        templateTablaClientes.querySelector('#editarPersona').dataset.id = persona.id_persona;
        templateTablaClientes.querySelector('#eliminarPersona').dataset.id = persona.id_persona;
        
        const clone = templateTablaClientes.cloneNode(true);
        fragmento.appendChild(clone);
    });

    contenedorTablaCliente.appendChild(fragmento);
}

//Delegación para cambiar campos de acuerdo al tipo de persona
const tipoDocumento = document.querySelector('#tipoDocumento');
const contenedorDatosCliente = document.querySelector('#contenedorDatosCliente');

function mostrarCamposCliente() {
    const tipo = tipoDocumento.value;

    if (tipo === 'RUC') {
        contenedorDatosCliente.innerHTML = `
            <div class="col">
                <div class="input-style mb-3">
                    <input id="nombres" class="input-style-error" type="text" placeholder=" ">
                    <label for="nombres">
                        <i class="bi bi-person me-2"></i>Razón Social
                    </label>
                </div>
            </div>
        `;
    } else {
        contenedorDatosCliente.innerHTML = `
            <div class="col-lg-6">
                <div class="input-style mb-3">
                    <input id="nombres" class="input-style-error" type="text" placeholder=" ">
                    <label for="nombres">
                        <i class="bi bi-person me-2"></i>Nombres
                    </label>
                </div>
            </div>
            <div class="col-lg-6">
                <div class="input-style mb-3">
                    <input id="apellidos" class="input-style-error" type="text" placeholder=" ">
                    <label for="apellidos">
                        <i class="bi bi-person me-2"></i>Apellidos
                    </label>
                </div>
            </div>
        `;
    }
}

tipoDocumento.addEventListener('change', mostrarCamposCliente);
mostrarCamposCliente();

//Delegación para registrar una nueva persona
document.addEventListener('click', function(event) {
    const btnRegistrar = event.target.closest('#btnAñadirCliente');
    if (!btnRegistrar) {
        return;
    }

    let tipoDocumento = document.querySelector("#tipoDocumento").value;
    let documento = document.querySelector("#documento").value;
    let nombres = document.querySelector("#nombres").value;
    /* let apellidos = document.querySelector("#apellidos").value; */
    let apellidos = tipoDocumento === 'DNI' ? document.querySelector('#apellidos').value.trim(): ''
    let direccion = document.querySelector("#direccion").value;
    let telefono = document.querySelector("#telefono").value;
    /* let correo = document.querySelector("#correoRegistro").value;
    let password = document.querySelector("#passwordRegistro").value; */

    if (!documento || !nombres || !telefono ) {
        mostrarToast('error', 'Campos Vacios', 'Ingrese los datos solicitados');
        return;
    }
    if (tipoDocumento == 'RUC') {
        if (documento.length != 11) {
            mostrarToast('error', 'Error de datos', 'El RUC debe ser de 11 digitos');
            return;
        }
    }
    if (tipoDocumento == 'DNI') {
        if (documento.length != 8) {
            mostrarToast('error', 'Error de datos', 'El DNI debe ser de 8 digitos');
            return;
        }
    }

    let correo = documento + '@gmail.com';
    let password = 'innova123';
    let tipo_persona = tipoDocumento === 'RUC' ? 'JURIDICA' : 'NATURAL';
    let tipo_documento = tipoDocumento;
    
    axios.post("/api/registrarPersona",
    {
        tipo_persona,
        tipo_documento,
        documento,
        nombres,
        apellidos,
        direccion,
        telefono,
        correo,
        password
    })
    .then(async(res) => {
        if (res.data.ok) {
            await cargarClientes();// Actualizar los datos
            listarClientes(); // Actualizar la tabla
            limpiarRegistro();

            $('#modalRegistro').modal("hide");

            if ($('.modal-backdrop').is(':visible')) {
                $('.modal-backdrop').remove();
            }
            mostrarToast('exito', 'Registro Exitoso', 'Los datos fueron registrados correctamente');
        } else {
            alert(res.data.mensaje);
        }

    })
    .catch((error) => {
        if (error.response) {
        mostrarToast('error', 'Error', error.response.data.mensaje);
        }
    });
});

function limpiarRegistro() {
    /* document.getElementById("registroBody").reset(); */
    let tipoDocumento = document.querySelector("#tipoDocumento").value;
    document.querySelector("#tipoDocumento").value = 'DNI';
    document.querySelector("#documento").value ='';
    document.querySelector("#nombres").value ='';
    tipoDocumento === 'DNI' ? document.querySelector('#apellidos').value = '': ''
    document.querySelector("#direccion").value = '';
    document.querySelector("#telefono").value ='';
    mostrarCamposCliente();
}

//Delegacion para ver vehiculos de las personas
document.addEventListener('click', async event => {
    const boton = event.target.closest('#verVehiculo');

    if (!boton || boton.disabled) return;

    const persona = listadoGeneralClientes.find(p => p.id_persona == boton.dataset.id);
    
    if (!persona) {
        mostrarToast('error', 'Error', 'No se encontró el cliente');
        return;
    }

    boton.disabled = true;

    try {
        // Primero cargar los datos.
        await cargarVehiculosPersona(persona.id_persona);
        
        // Después preparar y dibujar el modal.
        cargarDatosPersonaVehiculo(persona);
        
        limpiarCamposVehiculo();

        document.querySelector('#contenedorAgregarVehiculo').classList.add('d-none');
        document.querySelector('#btnAgregarVehiculo').classList.remove('d-none');

        
        listarVehiculosPersona();
        const modalElement = document.querySelector('#modalListarVehiculos');
        const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
        modal.show();

        

    } catch (error) {
        console.log(error);
        
        mostrarToast('error','Error',error.response?.data?.mensaje || error.message);

    } finally {
        boton.disabled = false;
    }
});

function listarVehiculosPersona() {
    const contenedor = document.querySelector('#contenedorVehiculos');
    const template = document.querySelector('#templateVehiculo').content;

    contenedor.innerHTML = '';

    document.querySelector('#vehiculoVacio').textContent = listadoVehiculosPersona.length === 0 ? 'Este cliente no tiene vehículos.' : '';

    listadoVehiculosPersona.forEach(vehiculo => {
        const clone = template.cloneNode(true);

        clone.querySelector('.placa').textContent = vehiculo.placa;
        /* clone.querySelector('.marca-modelo').textContent = [vehiculo.marca, vehiculo.modelo].filter(Boolean).join(' / ') || '—'; */
        clone.querySelector('.marca').textContent = vehiculo.marca;
        clone.querySelector('.modelo').textContent = vehiculo.modelo;
        clone.querySelector('.anio').textContent = vehiculo.anio;
        clone.querySelector('.btn-editar-vehiculo').dataset.id = vehiculo.id_vehiculo;
        clone.querySelector('.btn-eliminar-vehiculo').dataset.id = vehiculo.id_vehiculo;
        contenedor.appendChild(clone);
    });
}

/* Mostrar sus datos del cliente*/
function cargarDatosPersonaVehiculo(persona) {
    window.idPersonaVehiculo = persona.id_persona;

    document.querySelector('.doc-cliente-vehiculo').textContent = persona.documento;
    document.querySelector('.nombre-cliente-vehiculo').textContent = `${persona.nombres} ${persona.apellidos || ''}`;
}

function limpiarCamposVehiculo() {
    /* document.querySelector('#idVehiculo').value = ''; */
    document.querySelector('#placa').value = '';
    document.querySelector('#marca').value = '';
    document.querySelector('#modelo').value = '';
    document.querySelector('#anio').value = '';
    document.querySelector('#color').value = '';
    document.querySelector('#vin').value = '';
    document.querySelector('#numeroMotor').value = '';
    document.querySelector('#numeroChasis').value = '';
    document.querySelector('#observaciones').value = '';
}

document.querySelector('#btnAgregarVehiculo').addEventListener('click', () => {
    /* limpiarCamposVehiculo(); */
    document.querySelector('#tituloVehiculo').textContent = 'Registrar vehículo';
    document.querySelector('#contenedorAgregarVehiculo').classList.remove('d-none');
    document.querySelector('#btnAgregarVehiculo').classList.add('d-none');
});

document.querySelector('#btnCancelarVehiculo').addEventListener('click', () => { 
    limpiarCamposVehiculo();

    document.querySelector('#contenedorAgregarVehiculo').classList.add('d-none');
    document.querySelector('#btnAgregarVehiculo').classList.remove('d-none');
});

/* Guardar Vehiculos nuevo*/
document.querySelector('#btnGuardarVehiculo').addEventListener('click', async event => {
    const boton = event.currentTarget;

    if (boton.disabled) return;

    const idPersona = window.idPersonaVehiculo;
    /* const idVehiculo = document.querySelector('#idVehiculo').value; */

    const vehiculo = {
        idPersona,
        placa: document.querySelector('#placa').value.trim(),
        marca: document.querySelector('#marca').value.trim(),
        modelo: document.querySelector('#modelo').value.trim(),
        anio: document.querySelector('#anio').value.trim(),
        color: document.querySelector('#color').value.trim(),
        vin: document.querySelector('#vin').value.trim(),
        numeroMotor: document.querySelector('#numeroMotor').value.trim(),
        numeroChasis: document.querySelector('#numeroChasis').value.trim(),
        observaciones: document.querySelector('#observaciones').value .trim()
    };

    if (!vehiculo.placa || !vehiculo.marca || !vehiculo.modelo || !vehiculo.anio || !vehiculo.vin || !vehiculo.numeroMotor || !vehiculo.numeroChasis) {
        mostrarToast('advertencia', 'Importante', 'Todos los campos son obligatorios');
        return;
    }

    boton.disabled = true;

    try {
        let res = await axios.post('/api/registrarVehiculo' ,vehiculo);

        if (!res.data.ok) {
            mostrarToast('error', 'Error', res.data.mensaje);
            return;
        }

        mostrarToast('exito', 'Éxito', res.data.mensaje);

        limpiarCamposVehiculo();

        document.querySelector('#contenedorAgregarVehiculo').classList.add('d-none');
        document.querySelector('#btnAgregarVehiculo').classList.remove('d-none');

        // Cargar el arreglo y luego dibujar.
        try {
            await cargarVehiculosPersona(idPersona);
            listarVehiculosPersona();

        } catch (errorListado) {
            mostrarToast('advertencia','Registro guardado','Vuelve a abrir el modal para actualizar el listado');
        }

    } catch (error) {
        mostrarToast('error', 'Error', error.response?.data?.mensaje || 'No se pudo guardar el vehículo');

    } finally {
        boton.disabled = false;
    }
});

/* Listar datos del vehículo a editar*/
document.addEventListener('click', event => {
    const boton = event.target.closest('.btn-editar-vehiculo');

    if (!boton) return;

    const vehiculo = listadoVehiculosPersona.find(v => v.id_vehiculo == boton.dataset.id);

    if (!vehiculo) return;

    $('#modalListarVehiculos').modal("hide");
    /* if ($('.modal-backdrop').is(':visible')) {
        $('.modal-backdrop').remove();
    } */
    $('#modalEditarVehiculo').modal("show");

    window.idVehiculo = vehiculo.id_vehiculo;
    window.idPersona = vehiculo.id_persona;
    document.querySelector('#editarPlaca').value = vehiculo.placa;
    document.querySelector('#editarMarca').value = vehiculo.marca;
    document.querySelector('#editarModelo').value = vehiculo.modelo;
    document.querySelector('#editarAnio').value = vehiculo.anio;
    document.querySelector('#editarColor').value = vehiculo.color;
    document.querySelector('#editarVin').value = vehiculo.vin;
    document.querySelector('#editarNumeroMotor').value = vehiculo.numero_motor;
    document.querySelector('#editarNumeroChasis').value = vehiculo.numero_chasis;
    document.querySelector('#editarObservaciones').value = vehiculo.observaciones;
    document.querySelector('#btnGuardarVehiculoEditar').dataset.id = vehiculo.id_vehiculo;

    document.querySelector('#tituloVehiculoEditar').textContent = 'Editar vehículo';

});

//btn cancelar editar vehiculo
document.addEventListener('click', async function(event) {
    const boton = event.target.closest('#btnCancelarVehiculoEditar');
    if (!boton) return;
    $('#modalEditarVehiculo').modal("hide");

    /* if ($('.modal-backdrop').is(':visible')) {
        $('.modal-backdrop').remove();
    }
 */
    $('#modalListarVehiculos').modal("show");
    
});


//Guardar datos modificados
document.addEventListener('click', async function(event) {
    const boton = event.target.closest('#btnGuardarVehiculoEditar');

    if (!boton) {return;}

    try {
        let idPersona = window.idPersona;
        let idVehiculo = document.querySelector('#btnGuardarVehiculoEditar').dataset.id;
        const vehiculo = {
            placa: document.querySelector('#editarPlaca').value.trim(),
            marca: document.querySelector('#editarMarca').value,
            modelo: document.querySelector('#editarModelo').value,
            anio: document.querySelector('#editarAnio').value,
            color: document.querySelector('#editarColor').value.trim(),
            vin: document.querySelector('#editarVin').value.trim(),
            numeroMotor: document.querySelector('#editarNumeroMotor').value.trim(),
            numeroChasis: document.querySelector('#editarNumeroChasis').value.trim(),
            observaciones: document.querySelector('#editarObservaciones').value
        };
        const res = await axios.put('/api/editarVehiculo/' + idVehiculo, vehiculo);
        if (res.data.ok) {
            mostrarToast('exito', 'Correcto', res.data.mensaje);
            await cargarVehiculosPersona(idPersona);// Actualizar los datos
            listarVehiculosPersona();
            // Cerrar modal
            $('#modalEditarVehiculo').modal("hide");

            /* if ($('.modal-backdrop').is(':visible')) {
                $('.modal-backdrop').remove();
            } */
            $('#modalListarVehiculos').modal("show");            
        }
    } catch (error) {

        console.error('Error editando vehiculo:', error);
        console.log('Respuesta del backend:', error.response?.data);
        mostrarToast('error', 'Error', error.response?.data?.mensaje || error.message);

        if (error.response) {

            mostrarToast('error', 'Error', error.response.data.mensaje);
        }
    }
});

/* Eliminar vehículo */
document.addEventListener('click', async event => {
    const boton = event.target.closest('.btn-eliminar-vehiculo');

    if (!boton || boton.disabled) return;

    if (!confirm('¿Desea eliminar este vehículo del listado?')) return;

    const idPersona = window.idPersonaVehiculo;
    const idVehiculo = boton.dataset.id;

    boton.disabled = true;

    try {
        const res = await axios.delete('/api/eliminarVehiculo/' + idVehiculo);

        if (res.data.ok) {

            mostrarToast('exito', 'Éxito', res.data.mensaje);
            await cargarVehiculosPersona(idPersona);
            listarVehiculosPersona();

        }else{
            mostrarToast('error', 'Error', res.data.mensaje);
            return;
        }

    } catch (error) {
        mostrarToast('error', 'Error', error.response?.data?.mensaje || 'No se pudo eliminar el vehículo');

    } finally {
        boton.disabled = false;
    }
});

/* Consultar placa y llenar los inputs */
document.querySelector('#btnConsultarPlaca').addEventListener('click', async () => {
    const boton = document.querySelector('#btnConsultarPlaca');
    const placa = document.querySelector('#placa').value.trim();

    if (!placa) {
        mostrarToast('advertencia', 'Importante', 'Ingrese la placa');
        return;
    }

    const contenidoBoton = boton.innerHTML;

    boton.disabled = true;
    boton.textContent = 'Consultando...';

    try {
        const res = await axios.post('/api/consultarPlaca', {placa});

        if (!res.data.ok) {
            mostrarToast('advertencia', 'Aviso', res.data.mensaje);
            return;
        }

        // Si el usuario cambió la placa mientras esperaba, no llenar otros datos.
        if (document.querySelector('#placa').value.trim() !== placa) {
            return;
        }

        const vehiculo = res.data.vehiculo;       

        document.querySelector('#placa').value = vehiculo.placa;
        document.querySelector('#marca').value = vehiculo.marca;
        document.querySelector('#modelo').value = vehiculo.modelo;
        document.querySelector('#anio').value = vehiculo.anio;
        document.querySelector('#color').value = vehiculo.color;
        document.querySelector('#vin').value = vehiculo.vin;
        document.querySelector('#numeroMotor').value = vehiculo.numero_motor;
        document.querySelector('#numeroChasis').value = vehiculo.numero_chasis;


        mostrarToast('exito', 'Correcto', 'Datos encontrados. Revise antes de guardar');

    } catch (error) {
        mostrarToast('error','Error', error.response?.data?.mensaje || 'No se pudo conectar con el servidor');

    } finally {
        boton.disabled = false;
        boton.innerHTML = contenidoBoton;
    }
});







//Cerrar Sesion
btnMenuCerrar.addEventListener('click', function() {

    contenedorReactivo.innerHTML = '';
    const clone = templateContenedorCerrar.cloneNode(true);
    fragmento.appendChild(clone);
    contenedorReactivo.appendChild(fragmento);

    const modalElement = document.querySelector('#modalCerrarSesion');

    if (!modalElement) {
        console.error('No se encontró el modal de cerrar sesión');
        return;
    }

    const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
    modal.show();

});
/* BTN Cancelar cerrar Sesion */
document.addEventListener('click', async function(event) {

    const boton = event.target.closest('#btnCancelarCerrarSesion');
    if (!boton) return;

    mostrarDashboard()
});

/* BTN Confirmar cerrar Sesion */
document.addEventListener('click', async function(event) {

    const boton = event.target.closest('#btnConfirmarCerrarSesion');
    if (!boton) return;

    try {
        const res = await axios.post('/api/logout');
        if (res.data.ok) {

            console.log(res.data.mensaje);
            window.location.href = '/';
        }

    } catch (error) {
        console.error('Error cerrando sesión:',error);

        if (error.response) {

            mostrarToast( 'error', 'Error', error.response.data.mensaje);
        } else {

            mostrarToast('error', 'Error', 'No se pudo cerrar sesión');
        }
    }

});


// ============================================================
// TOASTS / ALERTAS PERSONALIZADAS
// ============================================================
var toastTimeoutId = null;

function mostrarToast(tipo, titulo, mensaje) {
  var toast = document.getElementById('toastApp');
  var icono = document.getElementById('toastIcono');
  var elTitulo = document.getElementById('toastTitulo');
  var elMensaje = document.getElementById('toastMensaje');

  if (!toast || !icono || !elTitulo || !elMensaje) return;

  elTitulo.textContent = titulo;
  elMensaje.textContent = mensaje;

  var iconosPorTipo = {
    exito: 'bi-check-circle-fill',
    error: 'bi-x-circle-fill',
    info: 'bi-info-circle-fill',
    advertencia: 'bi-exclamation-triangle-fill'
  };

  toast.classList.remove('toast-exito', 'toast-error', 'toast-info', 'toast-advertencia');
  icono.classList.remove('bi-check-circle-fill', 'bi-x-circle-fill', 'bi-info-circle-fill', 'bi-exclamation-triangle-fill');

  toast.classList.add('toast-' + tipo);
  icono.classList.add(iconosPorTipo[tipo] || 'bi-info-circle-fill');

  toast.classList.add('is-visible');

  if (toastTimeoutId) clearTimeout(toastTimeoutId);
  toastTimeoutId = setTimeout(function() {
    toast.classList.remove('is-visible');
  }, 4000);
}

function inicializarToastCerrar() {
  var btnCerrar = document.getElementById('toastCerrar');
  var toast = document.getElementById('toastCertificado');
  if (!btnCerrar || !toast) return;

  btnCerrar.addEventListener('click', function() {
    toast.classList.remove('is-visible');
    if (toastTimeoutId) clearTimeout(toastTimeoutId);
  });
}

/* btnMenuGaleria.addEventListener('click', function(){
    contenedorReactivo.innerHTML = "";

    templateGaleria.querySelector('.mi-galeria').textContent = "Yo me reenderizo cuando haces clic en galeria";

    const clone = templateGaleria.cloneNode(true);
    fragmento.appendChild(clone);

    contenedorReactivo.appendChild(fragmento);
}); */
