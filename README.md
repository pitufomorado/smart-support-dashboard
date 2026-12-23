# Smartphone Support · Reparaciones a domicilio Qro

Tablero de mando interactivo para el taller de reparaciones de celulares y iPad en Querétaro. Muestra las citas reales del taller. Corre en el navegador sin backend ni APIs.

## Cómo abrirlo

Abre `index.html` directo en el navegador, o sirve la carpeta con un servidor local:

```bash
python3 -m http.server 8080
```

Luego visita `http://localhost:8080`.

## Qué incluye

- Arena circular con el monito de Smartphone Support, anillos estáticos y las citas de hoy dentro del círculo; el halo exterior muestra próximos días, garantías y pendientes con pastillas compactas
- Tarjetas de cliente de hoy apiladas a la izquierda del radar, con líneas de fibra y Cobrar
- Zona en L a la derecha y abajo para mensajes de WhatsApp y TikTok; al pasar el cursor o tocar uno se detiene, y el panel izquierdo muestra el mensaje, respuestas rápidas, envío y Confirmar cita
- Mano holográfica que jala hacia la arena el botcito de un mensaje confirmado, con insignia de reparación y destellos
- Caja Fuerte de producción con dial biométrico y odómetro, junto a Esperando refacción: al conseguir la pieza el cliente sube al halo exterior, y Pasar a hoy lo mete al radar con su tarjeta y Cobrar
- Garantía de 60 días, modo en vivo y banner de eventos del taller
- Alta manual con **+ Nuevo cliente**: citas de hoy, halo exterior, esperando refacción o mensaje en la zona L, con persistencia local

## Citas cargadas

- **Hoy, miércoles 23 de diciembre de 2026:** iPhone 11 (cambio de display y batería), iPhone 14 Pro Max, Samsung Galaxy S24 Ultra, iPhone 13 Pro Max e iPhone 13 (reparación, servicio por detallar)
- **Mañana, jueves 24 de diciembre de 2026:** iPhone 13 (cambio de batería)

Los nombres, teléfonos y precios que el taller no dio quedan como **Sin nombre**, **—** y **Precio por confirmar**. Si el navegador tenía datos de la vista previa anterior, el tablero limpia ese seed y conserva solo las altas manuales (`man-*`).
