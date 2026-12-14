import {
    CreateProcessedTicketDTO,
    UpdateProcessedTicketDTO,
    ProcessedTicketWithTicket,
} from "./ticket.types";

export interface TicketRepository {
    create(data: CreateProcessedTicketDTO): Promise<ProcessedTicketWithTicket>;
    update(data: UpdateProcessedTicketDTO, ticketId: number): Promise<ProcessedTicketWithTicket>;
    findAll(): Promise<ProcessedTicketWithTicket[]>;
    findAllByReview(review: boolean): Promise<ProcessedTicketWithTicket[]>;
    findById(id: number): Promise<ProcessedTicketWithTicket | null>;
    search(searchQuery: string): Promise<ProcessedTicketWithTicket[]>;
    createMany(data: CreateProcessedTicketDTO[]): Promise<ProcessedTicketWithTicket[]>;
}
