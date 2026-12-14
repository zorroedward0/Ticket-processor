import { TicketRepository } from "./ticket.repository.types";
import { TicketMapper } from "./ticket.mapper";
import { AppError } from "../../errors/app.error";
import { TicketClassifier } from "../ai/classifier.types";
import { CreateTicketDTO, ProcessedTicketWithTicketResponse, UpdateProcessedTicketDTO } from "./ticket.types";
import { FileProcessor } from "../file-processor/file-processor.service";
import { CreateProcessedTicketDTO } from './ticket.types'

export class TicketService {

    constructor(
        private readonly ticketRepository: TicketRepository,
        private readonly classifier: TicketClassifier | null,
        private readonly fileProcessor: FileProcessor
    ){}

    async createMany(type: string, data: unknown) : Promise<ProcessedTicketWithTicketResponse[]> {

        const tickets = await this.fileProcessor.parsedTickedFromJsonOrExcel(type, data);

        if(tickets.length <= 0){
            throw new AppError('No se ha enviado ningún ticket valido.', 400);
        }

        const validTickets: {
            ticket: CreateTicketDTO;
            position: number;
        }[] = [];

        let processedTickets: {
            ticket: CreateProcessedTicketDTO;
            position: number;
        }[] = [];

        for (let i = 0; i < tickets.length; i++) {

            const currentTicket = tickets[i];
            if (!currentTicket) continue;

            if (currentTicket.text.trim() === '') {
                processedTickets.push({
                ticket: {
                    category: 'OTRO',
                    priority: 'NORMAL',
                    review: true,
                    reason: 'El ticket fue enviado sin mensaje.',
                    ticket: {
                    text: currentTicket.text,
                    sourceId: currentTicket.id,
                    },
                },
                position: i,
                });
                continue;
            }

            validTickets.push({ ticket: currentTicket, position: i });
        }

        if (this.classifier === null) {

            for (const item of validTickets) {
                processedTickets.push({
                    ticket: {
                        category: 'OTRO',
                        priority: 'NORMAL',
                        review: true,
                        reason: 'Clasificador inactivo se envía a revisión.',
                        ticket: {
                        text: item.ticket.text,
                        sourceId: item.ticket.id,
                        },
                    },
                    position: item.position,
                });
            }

        } else {
            try{

                if (validTickets.length > 0) {
                    const remainingTickets = await this.classifier.processTickets(
                    validTickets.map((item) => item.ticket)
                    );

                    if(remainingTickets.length !== validTickets.length){
                        throw new AppError('Error datos recibidos del clasificador incompletos', 500);
                    }

                    remainingTickets.forEach((dto, index) => {
                    processedTickets.push({
                        ticket: dto,
                        position: validTickets[index].position,
                    });
                    });
                }


            }catch(error){

                for (const item of validTickets) {
                    processedTickets.push({
                        ticket: {
                            category: 'OTRO',
                            priority: 'NORMAL',
                            review: true,
                            reason: 'El clasificador falló; se envía a revisión.',
                            ticket: {
                            text: item.ticket.text,
                            sourceId: item.ticket.id,
                            },
                        },
                        position: item.position,
                    });
                }

            }
        }

        const orderedTickets: CreateProcessedTicketDTO[] = processedTickets
            .sort((a, b) => a.position - b.position)
            .map((item) => item.ticket);

        const createdTickets = await this.ticketRepository.createMany(orderedTickets);
        return TicketMapper.toResponseList(createdTickets);

    }

    async create(data: CreateTicketDTO): Promise<ProcessedTicketWithTicketResponse>{

        let processedTicket: CreateProcessedTicketDTO;

        if(data.text.trim() === ''){

            processedTicket= {
                category: 'OTRO',
                priority: 'NORMAL',
                review: true,
                reason: 'El ticket fue enviado sin mensaje.',
                ticket: {
                    text: data.text,
                    sourceId: data.id
                }
            };

            const createdTicket = await this.ticketRepository.create(processedTicket);

            return TicketMapper.toResponse(createdTicket);

        }

        if (this.classifier === null) {
            processedTicket = {
                category: 'OTRO',
                priority: 'NORMAL',
                review: true,
                reason: 'Clasificador inactivo, se envía a revisión.',
                ticket: {
                    text: data.text,
                    sourceId: data.id
                }
            }
        } else {
            try{
                processedTicket = await this.classifier.processTicket(data);
            }catch{
                processedTicket = {
                    category: 'OTRO',
                    priority: 'NORMAL',
                    review: true,
                    reason: 'El clasificador falló; se envía a revisión.',
                    ticket: {
                        text: data.text,
                        sourceId: data.id
                    }
                }
            }
        }

        const createdTicket = await this.ticketRepository.create(processedTicket);

        return TicketMapper.toResponse(createdTicket);

    }

    async update(data: UpdateProcessedTicketDTO, id: number): Promise<ProcessedTicketWithTicketResponse>{

        const currentTicket = await this.ticketRepository.findById(id);

        if(!currentTicket || currentTicket.review === false){
            throw new AppError('No se puede modificar un ticket procesado automáticamente.', 400)
        }

        const updatedTicket = await this.ticketRepository.update(data, id);

        return TicketMapper.toResponse(updatedTicket);

    }

    async getAll(): Promise<ProcessedTicketWithTicketResponse[]>{

        const tickets = await this.ticketRepository.findAll();
        return TicketMapper.toResponseList(tickets);

    }

    async getAllByReview(review: boolean): Promise<ProcessedTicketWithTicketResponse[]>{

        const tickets = await this.ticketRepository.findAllByReview(review);
        return TicketMapper.toResponseList(tickets);

    }

    async search(query: string): Promise<ProcessedTicketWithTicketResponse[]>{

        const tickets = await this.ticketRepository.search(query);
        return TicketMapper.toResponseList(tickets);

    }

}
