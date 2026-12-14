import {
    CreateProcessedTicketDTO,
    UpdateProcessedTicketDTO,
    ProcessedTicketWithTicket,
} from "../tickets/ticket.types";
import { TicketRepository } from "./ticket.repository.types";

interface MemoryRow {
    id: number;
    category: CreateProcessedTicketDTO['category'];
    priority: CreateProcessedTicketDTO['priority'];
    review: boolean;
    reason: string;
    createdAt: Date;
    updatedAt: Date;
    ticket: {
        id: number;
        text: string;
        sourceId: string;
        createdAt: Date;
        updatedAt: Date;
    };
}

export class InMemoryTicketRepository implements TicketRepository {

    private rows: MemoryRow[] = [];
    private nextId = 1;

    private toProcessedTicketWithTicket(row: MemoryRow): ProcessedTicketWithTicket {
        return {
            id: row.id,
            category: row.category,
            priority: row.priority,
            review: row.review,
            reason: row.reason,
            createdAt: row.createdAt,
            updatedAt: row.updatedAt,
            ticketId: row.ticket.id,
            ticket: {
                id: row.ticket.id,
                text: row.ticket.text,
                sourceId: row.ticket.sourceId,
                createdAt: row.ticket.createdAt,
                updatedAt: row.ticket.updatedAt,
            },
        };
    }

    private nextTicketId(): number {
        return this.rows.reduce((max, row) => Math.max(max, row.ticket.id), 0) + 1;
    }

    async create(data: CreateProcessedTicketDTO): Promise<ProcessedTicketWithTicket> {
        const now = new Date();
        const row: MemoryRow = {
            id: this.nextId++,
            category: data.category,
            priority: data.priority,
            review: data.review,
            reason: data.reason,
            createdAt: now,
            updatedAt: now,
            ticket: {
                id: this.nextTicketId(),
                text: data.ticket.text,
                sourceId: data.ticket.sourceId,
                createdAt: now,
                updatedAt: now,
            },
        };
        this.rows.push(row);
        return this.toProcessedTicketWithTicket(row);
    }

    async update(data: UpdateProcessedTicketDTO, ticketId: number): Promise<ProcessedTicketWithTicket> {
        const row = this.rows.find((r) => r.id === ticketId);
        if (!row) {
            const err = new Error('No se encontró un registro para actualizar.') as Error & { code: string };
            err.code = 'P2025';
            throw err;
        }
        row.category = data.category;
        row.priority = data.priority;
        row.review = data.review;
        row.reason = data.reason;
        row.updatedAt = new Date();
        return this.toProcessedTicketWithTicket(row);
    }

    async findAll(): Promise<ProcessedTicketWithTicket[]> {
        return [...this.rows]
            .sort((a, b) => a.id - b.id)
            .map((row) => this.toProcessedTicketWithTicket(row));
    }

    async findAllByReview(review: boolean): Promise<ProcessedTicketWithTicket[]> {
        return this.rows
            .filter((row) => row.review === review)
            .sort((a, b) => a.id - b.id)
            .map((row) => this.toProcessedTicketWithTicket(row));
    }

    async findById(id: number): Promise<ProcessedTicketWithTicket | null> {
        const row = this.rows.find((r) => r.id === id) ?? null;
        return row ? this.toProcessedTicketWithTicket(row) : null;
    }

    async search(searchQuery: string): Promise<ProcessedTicketWithTicket[]> {
        const needle = searchQuery.toLowerCase();
        return this.rows
            .filter((row) =>
                row.reason.toLowerCase().includes(needle) ||
                row.ticket.text.toLowerCase().includes(needle) ||
                row.ticket.sourceId.toLowerCase().includes(needle)
            )
            .sort((a, b) => a.id - b.id)
            .map((row) => this.toProcessedTicketWithTicket(row));
    }

    async createMany(data: CreateProcessedTicketDTO[]): Promise<ProcessedTicketWithTicket[]> {
        const created: ProcessedTicketWithTicket[] = [];
        for (const item of data) {
            created.push(await this.create(item));
        }
        return created;
    }

}
