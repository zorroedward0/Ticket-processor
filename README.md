# Ticket Processor — API de clasificación de tickets de soporte

API REST que recibe tickets de soporte y devuelve su categoría, prioridad y si requieren revisión humana. En modo `ONLINE` la clasificación la hace Gemini; en modo `OFFLINE`, o ante cualquier fallo del clasificador, el ticket se guarda directamente en revisión conservando su texto y su `sourceId`, sin perder el resto del lote.

Stack: Node.js 20+ / TypeScript, Express 5, Zod, Prisma 7 + PostgreSQL, Gemini (`@google/genai`), multer + read-excel-file para lotes JSON/Excel.

## 1. Pasos para ejecutar

```bash
git clone https://github.com/zorroedward0/Ticket-processor.git
cd Ticket-processor
npm install

cp .env.example .env     # configurar variables (lista siguiente)

npx prisma generate     # genera el cliente Prisma (obligatorio en ambos modos)

npm run db:migrate      # solo si MODE=ONLINE: crea las tablas en PostgreSQL

npm run dev             # servidor en http://localhost:3000
```

Otros scripts: `npm run check` (tipos), `npm run build && npm start` (producción), `npm run db:studio` (inspeccionar la base de datos).

Variables de entorno:

- `MODE`: `ONLINE` (IA + PostgreSQL) o `OFFLINE` (sin IA ni DB, todo en memoria). Si no se define, arranca en `OFFLINE`.
- `PORT`: opcional, puerto del servidor (por defecto `3000`).
- `DATABASE_URL`: en `ONLINE`, cadena de conexión PostgreSQL que usa la API en ejecución.
- `DIRECT_URL`: en `ONLINE`, cadena directa para las migraciones (con Neon/Supabase usar la cadena directa, no la *pooled*).
- `GEMINI_API_KEY`: en `ONLINE`, key de Gemini. Si falta, el servidor arranca igual y todo queda en revisión.
- `GEMINI_MODELS`: opcional, modelos de respaldo separados por coma (por defecto `gemini-2.5-flash`).
- `JSON_BODY_LIMIT`: opcional, límite del body JSON (por defecto `100kb`).
- `SERVER_URL`: opcional, URL pública para *self-ping* cada 14 min y evitar que el hosting duerma.

El modo se lee al arrancar: editar `.env` y reiniciar `npm run dev`.

- `MODE=OFFLINE` no necesita credenciales ni base de datos ni de Inteligencia Artificial: el clasificador queda inactivo y todo ticket con mensaje se guarda en revisión con razón `Clasificador inactivo se envía a revisión.` Ideal para probar el API en local.
- `MODE=ONLINE` clasifica con Gemini y persiste en PostgreSQL; requiere `DATABASE_URL`, `DIRECT_URL` y `GEMINI_API_KEY`. Si el clasificador falla (API caída, respuesta inválida o incompleta), el lote no se pierde: los tickets caen a revisión con razón `El clasificador falló; se envía a revisión.`

## 2. Modo de IA elegido

Gemini 2.5 Flash vía `@google/genai`, con salida estructurada (`responseSchema`) que fuerza un JSON con `category`, `priority`, `review` y `reason`, validado después con Zod. Se eligió el modelo *flash* por su equilibrio costo/velocidad en clasificación de textos cortos; `GEMINI_MODELS` permite listar modelos de respaldo ante fallos reintentables (404/429/5xx/timeout). Reglas que se le pasan al modelo: prioridad `ALTA` solo cuando la operación está totalmente detenida sin alternativa; revisión `true` si el mensaje es ambiguo; `OTRO` cuando el mensaje es claro pero no corresponde a ACCESO, FACTURACIÓN o FALLA TÉCNICA.

## 3. Endpoints

- `GET /health` — estado del servidor.
- `POST /api/tickets` — procesa un ticket: body `{"id": "TKT-001", "text": "..."}`.
- `POST /api/tickets/many` — procesa un lote: multipart, campo `file` con un JSON o XLSX.
- `GET /api/tickets` — lista todos los procesados.
- `GET /api/tickets/review/true` o `false` — filtra por revisión.
- `GET /api/tickets/search/:query` — busca en texto, `sourceId` y razón.
- `PUT /api/tickets/:id` — corrige un ticket solo si está en revisión.

Ejemplo de respuesta de éxito (`201`):

```json
{
  "status": "success",
  "data": {
    "id": 21,
    "category": "Otro",
    "priority": "Normal",
    "review": true,
    "reason": "El ticket fue enviado sin mensaje.",
    "text": "",
    "sourceId": "TKT-009"
  }
}
```

`id` es el identificador interno del sistema; `sourceId` es el id original del ticket (ver decisión técnica).

## 4. Decisión técnica: manejo de los ids

Conservar el id original en la respuesta y usar el id del sistema para el registro. Cada ticket llega con un id propio del origen (`sourceId`) y la respuesta del procesamiento lo devuelve tal cual, para que quien consume identifique de inmediato sus propios tickets en la respuesta rápida del procesamiento. Para el registro, cada ticket recibe un `id` interno determinado por el sistema y la base de datos, y es esa la referencia real para listar, filtrar, buscar y actualizar.

Razón: el id original no lo controla el sistema y puede repetirse entre lotes o incluso dentro del mismo lote, así que no sirve como clave única. Separando ambos se gana trazabilidad con el origen en la respuesta, sin arriesgar la integridad de los registros: `id` interno como clave estable y única, `sourceId` como puente hacia el origen.

## 5. Pendiente priorizado

Hacer más eficiente la respuesta del análisis con IA. Hoy todos los tickets válidos del lote se clasifican en una sola llamada a Gemini y la respuesta del procesamiento espera ese recorrido completo; esa llamada es el cuello de botella del sistema. Priorizaría atacarla por partes: dividir los lotes grandes en llamadas más pequeñas y en paralelo, cachear la clasificación de mensajes repetidos y ajustar el modelo o el prompt para respuestas más cortas.
