const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Crear una configuración de subida según la carpeta y reglas del tipo de archivo.
function crearMiddlewareArchivo({ carpeta, prefijo, tiposPermitidos, mensajeError, limiteMB }) {
    const rutaCarpeta = path.join(__dirname, '../../public/uploads', carpeta);

    if (!fs.existsSync(rutaCarpeta)) {
        fs.mkdirSync(rutaCarpeta, { recursive: true });
    }

    const storage = multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, rutaCarpeta);
        },
        filename: (req, file, cb) => {
            const extension = path.extname(file.originalname).toLowerCase();
            const sufijo = `${Date.now()}_${Math.round(Math.random() * 1E9)}`;
            cb(null, `${prefijo}_${sufijo}${extension}`);
        }
    });

    return multer({
        storage,
        fileFilter: (req, file, cb) => {
            if (tiposPermitidos.includes(file.mimetype)) {
                cb(null, true);
            } else {
                cb(new Error(mensajeError));
            }
        },
        limits: {
            fileSize: limiteMB * 1024 * 1024
        }
    });
}

// Evidencias: imágenes JPG, PNG o WEBP de hasta 5 MB.
const uploadEvidencias = crearMiddlewareArchivo({
    carpeta: 'evidencias',
    prefijo: 'evidencia',
    tiposPermitidos: ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'],
    mensajeError: 'Solo se permiten imágenes JPG, PNG o WEBP',
    limiteMB: 5
});

// Certificados: archivos PDF de hasta 10 MB.
const uploadCertificados = crearMiddlewareArchivo({
    carpeta: 'certificados',
    prefijo: 'certificado',
    tiposPermitidos: ['application/pdf'],
    mensajeError: 'Solo se permiten archivos PDF',
    limiteMB: 10
});

module.exports = {
    uploadEvidencias,
    uploadCertificados
};
