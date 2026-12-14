import { prisma } from "../../config/database-prisma.config";
import {
    CreateProcessedTicketDTO,
    UpdateProcessedTicketDTO,
    ProcessedTicketWithTicket,
} from "../tickets/ticket.types";
import { TicketRepository } from "./ticket.repository.types";

export class PrismaTicketRepository implements TicketRepository{

    async create(data: CreateProcessedTicketDTO): Promise<ProcessedTicketWithTicket> {

        return prisma.processedTicket.create({
            data: {
                category: data.category,
                priority: data.priority,
                review: data.review,
                reason: data.reason,
                ticket: {
                    create: {
                        text: data.ticket.text,
                        sourceId: data.ticket.sourceId
                    }
                }
            },
            include: {
                ticket: true
            }
        });

    }

    async update(data: UpdateProcessedTicketDTO, ticketId: number): Promise<ProcessedTicketWithTicket> {

        return prisma.processedTicket.update({
            where: {id: ticketId},
            data: {
                category: data.category,
                priority: data.priority,
                review: data.review,
                reason: data.reason
            },
            include: {
                ticket: true
            }
        });

    }

    async findAll(): Promise<ProcessedTicketWithTicket[]> {

        return prisma.processedTicket.findMany({
            include: {
                ticket: true
            },
            orderBy: {
                id: 'asc'
            }
        });

    }

    async findAllByReview(review: boolean): Promise<ProcessedTicketWithTicket[]> {

        return prisma.processedTicket.findMany({
            where: {review},
            include: {
                ticket: true
            },
            orderBy: {
                id: 'asc'
            }
        });


    }

    async findById(id: number): Promise<ProcessedTicketWithTicket | null> {

        return prisma.processedTicket.findFirst({
            where: {id},
            include: {
                ticket: true
            },
            orderBy: {
                id: 'asc'
            }
        });


    }

    async search(searchQuery: string): Promise<ProcessedTicketWithTicket[]> {

        return prisma.processedTicket.findMany({
            where: {
                OR: [
                        {
                            reason: {
                                contains: searchQuery
                            }
                        },
                        {
                            ticket: {
                                text: {
                                    contains: searchQuery
                                }
                            }
                        },
                        {
                            ticket: {
                                sourceId: {
                                    contains: searchQuery
                                }
                            }
                        }
                ]
            },
            include: {
                ticket: true
            }
        });
    }

    async createMany(data: CreateProcessedTicketDTO[]): Promise<ProcessedTicketWithTicket[]> {
        if (data.length === 0) return [];

        return prisma.$transaction(async (tx) => {
            const lastTicket = await tx.ticket.findFirst({
                orderBy: { id: 'desc' },
                select: { id: true },
            });
            const lastId = lastTicket?.id ?? 0;

            await tx.ticket.createMany({
                data: data.map((item) => ({
                    text: item.ticket.text,
                    sourceId: item.ticket.sourceId,
                })),
            });

            const createdTickets = await tx.ticket.findMany({
                where: { id: { gt: lastId } },
                orderBy: { id: 'asc' },
                select: { id: true },
            });

            await tx.processedTicket.createMany({
                data: data.map((item, index) => ({
                    category: item.category,
                    priority: item.priority,
                    review: item.review,
                    reason: item.reason,
                    ticketId: createdTickets[index].id,
                })),
            });

            return tx.processedTicket.findMany({
                where: {
                    ticketId: { in: createdTickets.map((t) => t.id) },
                },
                include: {
                    ticket: true,
                },
                orderBy: {
                    id: 'asc',
                },
            });
        }, {
            maxWait: 10000,
            timeout: 15000,
        });
    }


}
