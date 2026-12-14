import { Prisma } from "@prisma/client";
import { z } from "zod";
import { createProcessedTickeSchema, createTicketSchema, updateProcessedTickeSchema } from "./ticket.schema";

export type ProcessedTicketWithTicket = Prisma.ProcessedTicketGetPayload<{
    include: {
        ticket: true;
    };
}>;

export type CreateProcessedTicketDTO = z.infer<typeof createProcessedTickeSchema>;

export type UpdateProcessedTicketDTO = z.infer<typeof updateProcessedTickeSchema>;

export type CreateTicketDTO = z.infer<typeof createTicketSchema>;

export interface ProcessedTicketWithTicketResponse {
    id: number;
    category: string;
    priority: string;
    review: boolean;
    reason: string;
    text: string;
    sourceId: string;
}