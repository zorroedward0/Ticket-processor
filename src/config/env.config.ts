import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const baseEnvSchema = z.object({
    PORT: z.coerce.number({ error: "Puerto no configurado." }).min(1).default(3000),
    SERVER_URL: z.url({ error: "Url de servidor no configurada." }).optional(),
    JSON_BODY_LIMIT: z.string({ error: "Límite de tamaño de body no configurado." }).default("100kb"),
});

const offlineEnvSchema = baseEnvSchema.extend({
    MODE: z.literal("OFFLINE"),
});

const onlineEnvSchema = baseEnvSchema.extend({
    MODE: z.literal("ONLINE"),
    DATABASE_URL: z.url({ error: "Url de base de datos no configurada." }),
    GEMINI_API_KEY: z.string({ error: "Api key de gemini no configurada." }).optional(),
    GEMINI_MODELS: z.string({ error: "Modelos de gemini no configurados." }).optional(),
});

const envSchema = z.discriminatedUnion("MODE", [
    offlineEnvSchema,
    onlineEnvSchema,
]);

const parsedEnv = envSchema.safeParse({
    ...process.env,
    MODE: process.env.MODE?.toUpperCase() ?? "OFFLINE",
});

if (!parsedEnv.success) {
    console.error(
        "Variables de entorno no configuradas:\n",
        z.prettifyError(parsedEnv.error)
    );
    process.exit(1);
}

export const env = parsedEnv.data;
