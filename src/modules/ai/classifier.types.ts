import { CreateProcessedTicketDTO, CreateTicketDTO } from "../tickets/ticket.types";

export interface TicketClassifier {
    processTickets(tickets: CreateTicketDTO[]): Promise<CreateProcessedTicketDTO[]>;
    processTicket(ticket: CreateTicketDTO): Promise<CreateProcessedTicketDTO>;
}
