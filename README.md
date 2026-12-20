# Smartphone Support · Reparaciones a domicilio Qro

Tablero de mando interactivo para el taller de reparaciones de celulares y iPad en Querétaro. Es una vista previa visual con **datos de ejemplo / simulados**. Corre en el navegador sin backend ni APIs.

## Cómo abrirlo

Abre `index.html` directo en el navegador, o sirve la carpeta con un servidor local:

```bash
python3 -m http.server 8080
```

Luego visita `http://localhost:8080`.

## Qué incluye

- Núcleo del Taller con radar de equipos, semáforo por horas sin avance y bot central
- Mesa de Bots: orbes de roles que salen de su puesto, vuelan al radar y regresan
- Clasificador Láser por tipo de falla: pantalla, batería, carga, mojado e iPad
- Equipos, citas a domicilio (9:00 a 18:00) y botcitos de espera de TikTok / WhatsApp
- Ficha del cliente con teléfono, hora, falla y botón Confirmar a Bóveda
- Bóveda del Día con candado para las citas ya confirmadas
- Semáforo de mensajes: verde 0–4 h, naranja 4–24 h, rojo más de 24 h
- Caja / producción del día con odómetro en MXN y gráfica de avance
- Garantía de 60 días, modo en vivo y banner de eventos del taller
