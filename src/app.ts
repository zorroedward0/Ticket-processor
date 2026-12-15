import express, {type Application , type Request, type Response} from 'express';
import { env } from './config/env.config';
import { errorMiddleware } from './middlewares/error.middleware';
import https from 'https';
import ticketRouters from './modules/tickets/ticket.routes';
import dns from 'node:dns';
import cors from 'cors';

dns.setServers(['8.8.8.8', '1.1.1.1']);
dns.setDefaultResultOrder('ipv4first');

export function createApp(): Application {

    const app: Application = express();

    app.use(cors()); 

    app.use(express.json({limit: env.JSON_BODY_LIMIT}));

    app.get('/health', (req: Request, res: Response) => {
        res.status(200).json({status: 'ok', message: 'Servidor corriendo correctamente'});
    });

    app.use('/api/tickets', ticketRouters);

    if (env.SERVER_URL) {
        setInterval(() => {
            const url: string = env.SERVER_URL as string;
            https.get(url, (res) => {
                console.log(`Self-ping exitoso: Código ${res.statusCode}`);
            }).on('error', (err: Error) => {
                console.error('Error en el self-ping:', err.message);
            });
        }, 14 * 60 * 1000);
    }

    app.use(errorMiddleware);

    return app;
}

function startServer(): void {

    const app: Application = createApp();
    const PORT: number = env.PORT;

    app.listen(PORT, () => {
        console.log(`Servidor corriendo en el puerto ${PORT} (modo ${env.MODE})`);
    });
}

if (process.env.NODE_ENV !== 'test' && process.argv[1]?.includes('app')) {
    startServer();
}
