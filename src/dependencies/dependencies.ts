import { env } from "../config/env.config";
import { GeminiService } from "../modules/ai/gemini.service";
import { TicketClassifier } from "../modules/ai/classifier.types";
import { FileProcessor } from "../modules/file-processor/file-processor.service";
import { TicketController } from "../modules/tickets/ticket.controller";
import { PrismaTicketRepository } from "../modules/tickets/ticket.repository";
import { InMemoryTicketRepository } from "../modules/tickets/ticket.repository-inmemory";
import { TicketRepository } from "../modules/tickets/ticket.repository.types";
import { TicketService } from "../modules/tickets/ticket.service";

const fileProcessorService = new FileProcessor();

let classifier: TicketClassifier | null = null;
let ticketRepository: TicketRepository;

if (env.MODE === 'ONLINE' && env.GEMINI_API_KEY) {

    const models = (env.GEMINI_MODELS ?? 'gemini-2.5-flash')
        .split(',')
        .map((model) => model.trim())
        .filter((model) => model !== '');

    classifier = new GeminiService(env.GEMINI_API_KEY, models);

} else if (env.MODE === 'ONLINE') {

    console.warn('GEMINI_API_KEY no configurada los ticket quedarán en revisión.');

}

if (env.MODE === 'ONLINE') {
    ticketRepository = new PrismaTicketRepository();
} else {
    ticketRepository = new InMemoryTicketRepository();
}

const ticketService = new TicketService(ticketRepository, classifier, fileProcessorService);
export const ticketController = new TicketController(ticketService);
