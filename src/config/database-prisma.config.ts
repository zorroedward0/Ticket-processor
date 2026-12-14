import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { env } from './env.config';

let client: PrismaClient | undefined;

function getPrismaClient(): PrismaClient {
    if (env.MODE !== 'ONLINE') {
        throw new Error(
            'La base de datos solo está disponible en modo online.'
        );
    }

    if (!client) {
        const pool = new Pool({
            connectionString: env.DATABASE_URL,
            max: 5,
            connectionTimeoutMillis: 10000,
            idleTimeoutMillis: 30000,
        });

        const adapter = new PrismaPg(pool);
        client = new PrismaClient({ adapter });
    }

    return client;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
    get(_target, prop, receiver) {
        return Reflect.get(getPrismaClient(), prop, receiver);
    },
});
