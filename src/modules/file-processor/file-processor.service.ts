import { readSheet, parseSheetData } from 'read-excel-file/node';
import { AppError } from '../../errors/app.error';
import { createTicketArraySchema } from '../tickets/ticket.schema';
import { CreateTicketDTO } from '../tickets/ticket.types';

const ticketSchema = {
  text: {
    column: 'text',
    type: String,
    required: false,
  },
  id: {
    column: 'id',
    type: String,
    required: true
  }
};

export class FileProcessor{

  private async  parseTicketsFromExcel(buffer: Buffer): Promise<CreateTicketDTO[]> {
    
    const rawData = await readSheet(buffer);

    if (rawData.length === 0) {
      throw new AppError('El archivo Excel está vacío.', 400);
    }

    const normalizedHeaders = rawData[0].map((header) =>
      typeof header === 'string' ? header.trim().toLowerCase() : String(header ?? '')
    );

    const hasRequiredHeaders =
      normalizedHeaders.includes('text') && normalizedHeaders.includes('id');

    if (!hasRequiredHeaders) {
      throw new AppError('Encabezados en las columnas invalidos.', 400);
    }

    rawData[0] = normalizedHeaders;

    const { objects, errors } = parseSheetData<CreateTicketDTO>(rawData, ticketSchema);

    if (errors && errors.length > 0) {

      const formattedErrors = errors.map(
        (e) => `Fila ${e.row}, columna "${e.column}": ${e.error}`
      );

      throw new AppError(`Errores de validación : ${formattedErrors.join(' | ')}`, 400);
    }

    if (!objects || objects.length === 0) {
      throw new AppError('El archivo Excel no contiene registros válidos.', 400);
    }

    return objects.map((row) => ({
        text: String(row.text ?? '').trim(),
        id: String(row.id).trim()
    }));

  }

  private parsedTicketsFromJson(rawData: unknown): CreateTicketDTO[] {

    const parsedData = createTicketArraySchema.parse(rawData);

    return parsedData.map((row) => ({
        text: String(row.text).trim(),
        id: String(row.id).trim()
    }));

  }

  async parsedTickedFromJsonOrExcel(type: string, data: unknown): Promise<CreateTicketDTO[]> {

    if(type !== 'xlsx' && type !== 'json'){
      throw new AppError('Tipo de archivo para parseo no valido.', 400);
    }

    if(type !== 'xlsx'){
      return this.parsedTicketsFromJson(data);
    }

    if(!Buffer.isBuffer(data)){
      throw new AppError('Informacion a parsear no permitida.', 400);
    }

    return this.parseTicketsFromExcel(data);

  }

}
