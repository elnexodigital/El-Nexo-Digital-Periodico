import type { NewsBroadcast } from '../types.ts';

// Nota: Las URLs anteriores de dgb6icyzx devolvían 404 a las 10:00 y 12:00.
// Cuando subas nuevos micros horarios válidos, podés asignarlos acá por hora (ej. 10: { ... }).
export const NEWS_BROADCASTS: Record<number, NewsBroadcast> = {};

