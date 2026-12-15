import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import {Prisma} from '@prisma/client';
import { AppError } from '../errors/app.error';
import { env } from '../config/env.config';

export function errorMiddleware (err: Error, req: Request, res: Response, next: NextFunction){

    console.log(err);

    if(err instanceof AppError) {
        return res.status(err.statusCode).json({
            status: 'error',
            message: err.message
        });
    }

    if(err instanceof ZodError) {
        return res.status(400).json({
            status: 'error',
            message: 'Datos de entrada inválidos',
            errors: err.issues.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message
            }))
        });
    }

    if(err instanceof Prisma.PrismaClientKnownRequestError) {
        if(err.code === 'P2002') {
            return res.status(409).json({
                status: 'error',
                message: 'Ya existe un registro con el mismo valor.',
            });
        }
        if(err.code === 'P2025') {
            return res.status(404).json({
                status: 'error',
                message: 'Registro no encontrado.',
            });
        }
        if (err.code === 'P1001' || err.code === 'P2024') {
            return res.status(503).json({
                status: 'error',
                message: 'No se pudo conectar con la base de datos. Intenta nuevamente.',
            });
        }
    }

    return res.status(500).json({
        status: 'error',
        message: 'Error interno del servidor'
    });
    
}