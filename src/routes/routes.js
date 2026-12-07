const express = require('express');
const router =  express.Router();

//Middlewares
const {verificarToken, verificarVista, verificarRol, verificarRolVista} = require('../middleware/authMiddleware');
const upload = require('../middleware/fileMiddleware');

//Controllers
const controladorAuth = require('../controllers/controllerAuth');
const controladorPersona = require('../controllers/controllerPersona');
const controladorVehiculo = require('../controllers/controllerVehiculo');

/* vistas de reenderizado */
router.get('/', (req, res) => {
    res.render('index');
});

/* Reenderizado y validacion de rutas para los diferetnes perfiles*/
router.get('/root', verificarVista,verificarRolVista('ROOT'),(req, res) => {
    res.render('root', {
        usuario: req.usuario
    });
});
router.get('/admin', verificarVista,verificarRolVista('ADMINISTRADOR'),(req, res) => {
    res.render('administrador', {
        usuario: req.usuario
    });
});

router.get('/mecanico', verificarVista, verificarRolVista('MECANICO'),(req, res) => {
    res.render('mecanico', {
        usuario: req.usuario
    });
});

router.get('/cliente', verificarVista, verificarRolVista('CLIENTE'),(req, res) => {
    res.render('cliente', {
        usuario: req.usuario
    });
});


// end point de backend y Restringir las API por rol
router.post('/api/login', controladorAuth.login);
router.post('/api/logout', controladorAuth.logout);
router.get('/api/listarPersonas', verificarToken, controladorPersona.listarPersonas);
router.get('/api/listarUsuarios',verificarToken, controladorPersona.listarUsuarios);
router.post('/api/registrarPersona', controladorPersona.registrarPersona);
router.put('/api/editarPersona/:idPersona', controladorPersona.actualizarPersona);
router.delete('/api/eliminarPersona/:idPersona', controladorPersona.eliminarPersona);

router.get('/api/vehiculosPersona/:idPersona', verificarToken,verificarRol('ADMINISTRADOR', 'MECANICO'),controladorVehiculo.listarVehiculosPorPersona);
router.post('/api/consultarPlaca',verificarToken,verificarRol('ADMINISTRADOR', 'MECANICO'),controladorVehiculo.consultarPlaca);
router.post('/api/registrarVehiculo', verificarToken, verificarRol('ADMINISTRADOR', 'MECANICO'),controladorVehiculo.registrarVehiculo);
router.put('/api/editarVehiculo/:idVehiculo', verificarToken, verificarRol('ADMINISTRADOR', 'MECANICO'), controladorVehiculo.actualizarVehiculo);
router.delete('/api/eliminarVehiculo/:idVehiculo', verificarToken, verificarRol('ADMINISTRADOR', 'MECANICO'), controladorVehiculo.eliminarVehiculo);

module.exports = router;