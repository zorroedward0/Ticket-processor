import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import { Request, Response, NextFunction } from 'express';

export interface VerifiedFile {
    type: 'json' | 'xlsx';
    mime: string;
    ext: 'json' | 'xlsx';
    data?: Record<string, unknown> | unknown[];
}

declare global {
    namespace Express {
        interface Request {
            verifiedFile?: VerifiedFile;
        }
    }
}

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 }
});

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const handleUpload = (fieldName: string) => (req: Request, res: Response, next: NextFunction) => {
    const singleUpload = upload.single(fieldName);

    singleUpload(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(413).json({ error: 'El archivo excede el límite máximo permitido.' });
            }
            return res.status(400).json({ error: `Error al subir el archivo: ${err.message}` });
        }
        if (err) {
            return next(err);
        }
        next();
    });
};

const validateJsonOrXlsx = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se ha subido ningún archivo.' });
        }

        const buffer = req.file.buffer;
        const fileType = await fileTypeFromBuffer(buffer);

        if (fileType) {
            if (fileType.mime === XLSX_MIME) {
                req.verifiedFile = {
                    type: 'xlsx',
                    mime: XLSX_MIME,
                    ext: 'xlsx'
                };
                return next();
            }
            return res.status(415).json({ error: 'Formato no permitido solo se acepta XLSX.' });
        }

        if (buffer.includes(0x00)) {
            return res.status(415).json({ error: 'Archivo no soportado.' });
        }

        try {
            const textContent = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
            const parsedJson = JSON.parse(textContent);

            if (typeof parsedJson !== 'object' || parsedJson === null) {
                return res.status(415).json({ error: 'El archivo JSON debe contener informacion valida.' });
            }

            req.verifiedFile = {
                type: 'json',
                mime: 'application/json',
                ext: 'json',
                data: parsedJson
            };
            return next();
        } catch {
            return res.status(415).json({ error: 'El archivo debe ser un JSON válido o un XLSX.' });
        }

    } catch (error) {
        return res.status(500).json({ error: 'Error interno al validar el archivo.' });
    }
};

export const uploadJsonOrXlsx = (fieldName = 'file') => [
    handleUpload(fieldName),
    validateJsonOrXlsx
];
