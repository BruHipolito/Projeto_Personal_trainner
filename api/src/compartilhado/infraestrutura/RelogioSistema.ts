import type { Relogio } from "../dominio/Relogio.js";

/** Relógio real do sistema (architecture §4.2). */
export const relogioSistema: Relogio = { agora: () => new Date() };
