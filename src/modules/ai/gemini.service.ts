import { Type, Schema, GoogleGenAI } from "@google/genai";
import { ProcessedTicketCategory, ProcessedTicketPriority } from "@prisma/client";
import { AppError } from "../../errors/app.error";
import { CreateProcessedTicketDTO, CreateTicketDTO } from "../tickets/ticket.types";
import { arrayCreateProcessedTicketSchema, createProcessedTickeSchema } from "../tickets/ticket.schema";
import { ZodError } from "zod";
import { TicketClassifier } from "./classifier.types";

const PROCESSED_TASK_SCHEMA: Schema = {
    type: Type.ARRAY,
    description: "Lista de tickets procesados.",
        items: {
            type: Type.OBJECT,
            properties: {
                category:{
                    type: Type.STRING,
                    enum: Object.values(ProcessedTicketCategory),
                    description: "Categoria del ticket designada segun las especificaciones."
                },
                priority:{
                    type: Type.STRING,
                    enum: Object.values(ProcessedTicketPriority),
                    description: 'Prioridad del ticket designada segun las especificaciones.'
                },
                review:{
                    type: Type.BOOLEAN,
                    description: 'Revision humana es nesesaria o no.'
                },
                reason:{
                    type: Type.STRING,
                    description: 'Mensaje breve con motivo basado en el mensaje o fallo detectado.'
                },
                ticket:{
                    type:Type.OBJECT,
                    properties:{
                        text: {
                            type: Type.STRING,
                            description: 'Texto original del ticket.',
                        },
                        sourceId: {
                            type: Type.STRING,
                            description: 'Identificador original, alfanumerico del ticket.'
                        }
                    },
                    required: ['text', 'sourceId']
                },
            },
            required: ['category', 'priority', 'review', 'reason', 'ticket']
        }
}

const PROMT: string =
`
Eres un sistema experto de clasificación de tickets de soporte.
Analiza la lista de tickets proporcionada y devuelve una lista JSON con exactamente un resultado por cada ticket, conservando estrictamente el orden original.

REGLAS DE CLASIFICACIÓN:

1. category (Categoría):
- Valores permitidos: "ACCESO", "FACTURACION", "FALLA_TECNICA", "OTRO".
- Si el mensaje es claro pero no corresponde a ACCESO, FACTURACION o FALLA_TECNICA, clasifícalo como "OTRO" con review en false.

2. priority (Prioridad):
- Valores permitidos: "ALTA", "NORMAL".
- Usa "ALTA" ÚNICAMENTE cuando el mensaje indique explícitamente que la operación está detenida y no existe alternativa para continuar.
- En todos los demás casos, usa "NORMAL".

3. review (Revisión humana):
- Valores permitidos: true, false.
- Usa true si el texto es ambiguo, está vacío o solo trae espacios, en los demas casos usa false..

4. reason (Motivo):
- Escribe siempre una explicación breve, objetiva y directa basada únicamente en el contenido del mensaje.

5. ticket:
- Devuelve los valores exactos de "text" y el campo original "id" reemplazalo por "sourceId" sin modificar ni corregir su contenido.
`

export class GeminiService implements TicketClassifier {

    private readonly ai: GoogleGenAI;
    private readonly models: string[];

    constructor(apiKey: string, models: string[]) {
        this.ai = new GoogleGenAI({ apiKey });
        this.models = models;
    }

    async processTickets(data: CreateTicketDTO[], index: number = 0): Promise<CreateProcessedTicketDTO[]> {

        if (data.length === 0) return [];

        const currentModel = this.models[index];

        try {

            const response = await this.ai.models.generateContent({
                model: currentModel,
                contents: JSON.stringify(data),
                config: {
                    responseMimeType: "application/json",
                    responseSchema: PROCESSED_TASK_SCHEMA,
                    systemInstruction: PROMT
                },
            });

            if (!response.text) {
                throw { status: 503, message: "El modelo devolvió una respuesta vacía." };
            }

            const jsonResponse = JSON.parse(response.text);

            if (jsonResponse.length !== data.length) {
                throw new AppError('Error datos recibidos de Gemini incompletos.', 500);
            }
            console.log(currentModel);
            return arrayCreateProcessedTicketSchema.parse(jsonResponse);

        } catch (error) {

            const hasNextModel = index + 1 < this.models.length;

            if (hasNextModel && this.isRetryableError(error)) {
                return this.processTickets (data, index + 1);
            }

            console.error(`Error modelo gemini: ${error}`);
            throw new AppError('Error al procesar los tickets', 500);
        }

    }

    async processTicket(data: CreateTicketDTO, index: number = 0): Promise<CreateProcessedTicketDTO> {

        const currentModel = this.models[index];

        try {

            const response = await this.ai.models.generateContent({
                model: currentModel,
                contents: JSON.stringify([data]),
                config: {
                    responseMimeType: "application/json",
                    responseSchema: PROCESSED_TASK_SCHEMA,
                    systemInstruction: PROMT
                },
            });

            if (!response.text) {
                throw { status: 503, message: "El modelo devolvió una respuesta vacía." };
            }

            const jsonResponse = JSON.parse(response.text);

            const ticket = jsonResponse[0];

            return createProcessedTickeSchema.parse(ticket);

        } catch (error) {

            const hasNextModel = index + 1 < this.models.length;

            if (hasNextModel && this.isRetryableError(error)) {
                return this.processTicket (data, index + 1);
            }

            console.error(error);
            throw new AppError('Error al procesar el ticket', 500);
        }

    }

    private isRetryableError(error: unknown): boolean {

        if(error instanceof ZodError || error instanceof SyntaxError || error instanceof AppError){
            return true;
        }

        const err = error as { status?: number; code?: string; message?: string };
        const retryableCodes = [404, 429, 500, 502, 503, 504];

        if (err.status && retryableCodes.includes(err.status)) {
        return true;
        }

        if (!err.status && (err.code === "ETIMEDOUT" || err.code === "ECONNRESET" || err.message?.includes("fetch"))) {
            return true;
        }

        return false;
    }

}
