import { Request, Response } from 'express'; 
import { TicketService } from './ticket.service';
import { createTicketSchema, updateProcessedTickeSchema, validateBooleanSchema, validateNumberSchema, validateSringSchema } from './ticket.schema';

export class TicketController{

    constructor(
        private readonly ticketService: TicketService
    ){}

    async createMany(req: Request, res: Response): Promise<void>{

        if(!req.verifiedFile?.type || !req.verifiedFile){
            res.status(400).json({
                status: 'error',
                message: 'Archivo no valido para procesamiento.'
            });
            return
        }

        const type = req.verifiedFile.type;
        const data = type === 'json' ? req.verifiedFile.data : req.file?.buffer;

        if (!data) {
            res.status(400).json({
                status: 'error',
                message: 'Archivo no valido para procesamiento.'
            });
            return;
        }

        const ticket = await this.ticketService.createMany(type, data);

        res.status(201).json({
            status: 'success',
            data: ticket
        });

    }

    async create(req: Request, res: Response): Promise<void>{

        const dataParsed = createTicketSchema.parse(req.body);
        const ticket = await this.ticketService.create(dataParsed);

        res.status(201).json({
            status: 'success',
            data: ticket
        });

    }

    async update(req: Request, res: Response): Promise<void>{
        
        if(!req.params.id){
            res.status(400).json({
                status: 'error',
                message: 'El formato de la petición es invalido.'
            });
            return;
        }

        const id = validateNumberSchema.parse(req.params.id);

        const dataParsed = updateProcessedTickeSchema.parse(req.body);

        const ticket = await this.ticketService.update(dataParsed, id);

        res.status(200).json({
            status: 'success',
            data: ticket
        });

    }

    async getAll(req: Request, res: Response): Promise<void>{

        const tickets = await this.ticketService.getAll();

        res.status(200).json({
            status: 'success',
            data: tickets
        });

    }

    async getAllByReview(req: Request, res: Response): Promise<void>{

        if(!req.params.review){
            res.status(400).json({
                status: 'error',
                message: 'El formato de la petición es invalido.'
            });
            return;
        }

        const review = validateBooleanSchema.parse(req.params.review);

        const tickets = await this.ticketService.getAllByReview(review);

        res.status(200).json({
            status: 'success',
            data: tickets
        });

    }

    async search(req: Request, res: Response): Promise<void>{

        if(!req.params.query){
            res.status(400).json({
                status: 'error',
                message: 'El formato de la petición es invalido.'
            });
            return;
        }

        const query = validateSringSchema.parse(req.params.query);

        const tickets = await this.ticketService.search(query);

        res.status(200).json({
            status: 'success',
            data: tickets
        });

    }

}