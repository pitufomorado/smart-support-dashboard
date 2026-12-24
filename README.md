# Smartphone Support · Reparaciones a domicilio Qro

Tablero privado del taller de reparaciones a domicilio en Querétaro. El frontend se sirve con un backend Node.js. En local la persistencia queda en SQLite (`data/tablero.sqlite`). En la app publicada se usa Postgres, porque el disco del hosting no conserva datos entre reinicios.

## Cómo abrirlo en local

```bash
npm install
npm start
```

Luego visita `http://127.0.0.1:8080`. El frontend vive en `public/` y la API en `/api`.

## Citas cargadas

- **Miércoles 23 de diciembre de 2026:** iPhone 11 (cambio de display y batería), iPhone 14 Pro Max, Samsung Galaxy S24 Ultra, iPhone 13 Pro Max e iPhone 13 (reparación, servicio por detallar)
- **Jueves 24 de diciembre de 2026:** iPhone 13 (cambio de batería)

Los nombres, teléfonos y precios que el taller no dio quedan como **Sin nombre**, **—** y **Precio por confirmar**.

## API

Todas las rutas del tablero, salvo la ingesta de TikTok, piden la identidad de Grok Bot.

| Método | Ruta | Uso |
| --- | --- | --- |
| `GET` | `/api/health` | Salud del servidor |
| `GET` | `/api/state` | Estado completo `{ revision, board }` |
| `PUT` | `/api/state` | Guardar `{ revision, board }` |
| `GET` | `/api/events` | SSE de cambios de estado |
| `POST` | `/api/citas` | Alta de cita de hoy |
| `PATCH` | `/api/citas/:id` | Editar cita |
| `POST` | `/api/citas/:id/cobrar` | Cobrar cita |
| `DELETE` | `/api/citas/:id` | Eliminar cita |
| `POST` | `/api/mensajes` | Alta de mensaje |
| `PATCH` | `/api/mensajes/:id` | Editar mensaje |
| `POST` | `/api/mensajes/:id/confirmar` | Pasar mensaje a cita de hoy |
| `DELETE` | `/api/mensajes/:id` | Eliminar mensaje |
| `POST` | `/api/reset` | Volver a las citas reales iniciales |
| `POST` | `/api/ingest/tiktok` | Inyectar comentarios o DMs reales de TikTok |

### Ingesta de TikTok

Header: `Authorization: Bearer <TIKTOK_INGEST_TOKEN>` o `X-Ingest-Token: <TIKTOK_INGEST_TOKEN>`.

Un mensaje:

```json
{
  "id": "comentario-123",
  "usuario": "cliente.tiktok",
  "tipo": "comentario",
  "texto": "Se me rompió la pantalla del iPhone 13",
  "video": "https://www.tiktok.com/@taller/video/123",
  "fecha": "2026-12-24T15:00:00.000Z",
  "equipo": "iPhone 13"
}
```

Varios mensajes: un arreglo, o `{ "messages": [ ... ] }`. `id` deduplica. `tipo` es `comentario` o `dm`. `video` y `equipo` son opcionales.

En la app privada publicada, la rutina externa también necesita poder entrar al hosting de Grok Build, por ejemplo con el header `x-cursor-app-token`.
