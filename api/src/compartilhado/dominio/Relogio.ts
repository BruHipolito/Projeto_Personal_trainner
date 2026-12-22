/** Porta de tempo (architecture §4.2). Permite testar prazos sem esperar. */
export interface Relogio {
  agora(): Date;
}
