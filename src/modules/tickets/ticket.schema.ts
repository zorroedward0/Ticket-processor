import { ProcessedTicketCategory, ProcessedTicketPriority } from '@prisma/client';
import { z } from 'zod';

export const createProcessedTickeSchema = z.object({
    category: z.enum(ProcessedTicketCategory),
    priority: z.enum(ProcessedTicketPriority),
    review: z.boolean(),
    reason: z.string().min(1),
    ticket: z.object({
        text: z.string(),
        sourceId: z.string()
    })
});

export const arrayCreateProcessedTicketSchema = z.array(createProcessedTickeSchema);

export const updateProcessedTickeSchema = z.object({
    category: z.enum(ProcessedTicketCategory),
    priority: z.enum(ProcessedTicketPriority),
    review: z.boolean(),
    reason: z.string()
});

export const createTicketSchema = z.object({
    text: z.string({error: 'El mensaje del ticket debe ser un texto.'}),
    id: z.string({error: 'El id no puede estar vacio.'}).min(1)
});

export const createTicketArraySchema = z.array(createTicketSchema)

export const validateBooleanSchema = z
    .enum(["true", "false"])
    .transform((val) => val === "true");

export const validateNumberSchema= z.coerce.number().int().min(1);
export const validateSringSchema= z.string();