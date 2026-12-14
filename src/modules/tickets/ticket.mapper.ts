import { ProcessedTicketCategory, ProcessedTicketPriority } from '@prisma/client';
import { ProcessedTicketWithTicket, ProcessedTicketWithTicketResponse } from './ticket.types';

const tagsCategory: Record<ProcessedTicketCategory, string>= {
    ACCESO: 'Acceso',
    FACTURACION: 'Facturación',
    FALLA_TECNICA: 'Falla técnica',
    OTRO: 'Otro',
};

const tagsPriority: Record<ProcessedTicketPriority, string>= {
    ALTA: 'Alta',
    NORMAL: 'Normal'
};

export class TicketMapper{

    static toResponse(processedTicket: ProcessedTicketWithTicket): ProcessedTicketWithTicketResponse {
        return {
            id: processedTicket.id,
            category: tagsCategory[processedTicket.category],
            priority: tagsPriority[processedTicket.priority],
            review: processedTicket.review,
            reason: processedTicket.reason,
            text: processedTicket.ticket.text,
            sourceId: processedTicket.ticket.sourceId
        }
    }

    static toResponseList(processedTickets: ProcessedTicketWithTicket[]): ProcessedTicketWithTicketResponse[] {
        return processedTickets.map(ticket => this.toResponse(ticket));
    }
    
}