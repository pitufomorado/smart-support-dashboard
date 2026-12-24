import { handleApiSafe } from "../lib/api.js";

export default async function handler(request) {
  return handleApiSafe(request);
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
