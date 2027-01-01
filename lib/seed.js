export const UNKNOWN_CLIENT = "Sin nombre";
export const UNKNOWN_PHONE = "—";
export const TODAY_WINDOW = "Hoy · mié 23 dic";
export const TOMORROW_WINDOW = "jue 24 dic";

export function isSafeId(value) {
  return /^[A-Za-z0-9][A-Za-z0-9._:-]{0,120}$/.test(String(value || ""));
}

export function safeId(value, fallback) {
  const text = String(value || "").trim();
  return isSafeId(text) ? text : fallback;
}

export function cita(id, ventana, client, phone, device, service, price, paid) {
  return {
    id,
    hora: ventana,
    ventana,
    client,
    phone,
    device,
    service,
    price: price == null ? null : price,
    paid: !!paid,
  };
}

export function realSeedState() {
  return {
    appointments: [
      cita("real-hoy-01", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 11", "Cambio de display y batería", null, false),
      cita("real-hoy-02", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 14 Pro Max", "Reparación · servicio por detallar", null, false),
      cita("real-hoy-03", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "Samsung Galaxy S24 Ultra", "Reparación · servicio por detallar", null, false),
      cita("real-hoy-04", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 13 Pro Max", "Reparación · servicio por detallar", null, false),
      cita("real-hoy-05", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 13", "Reparación · servicio por detallar", null, false),
    ],
    futureDays: [
      {
        id: "manana",
        pill: "Mañana",
        citas: [
          cita("real-manana-01", TOMORROW_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 13", "Cambio de batería", null, false),
        ],
      },
    ],
    warranties: [],
    pendientes: [],
    parts: [],
    messages: [],
    clientBookings: [],
    reviews: [],
    streak: 0,
    repairsDone: 0,
    reparacionesMesManual: null,
  };
}

export function emptyBoard() {
  return realSeedState();
}
