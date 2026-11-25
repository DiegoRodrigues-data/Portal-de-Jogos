// Envio de e-mail. Em produção usa o SMTP de `SMTP_URL`; sem ele, não envia nada (o resumo fica só no
// painel). Os testes passam um `MemoryMailer` para ver o que teria saído.
import nodemailer from 'nodemailer';
import type { Config } from '../config';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
}

export interface Mailer {
  /** 'smtp' ou 'memoria' (testes). */
  kind: string;
  send(msg: MailMessage): Promise<void>;
}

export class MemoryMailer implements Mailer {
  kind = 'memoria';
  sent: MailMessage[] = [];
  /** Endereços que falham (para testar o reenvio). */
  failFor = new Set<string>();
  async send(msg: MailMessage) {
    if (this.failFor.has(msg.to)) throw new Error(`falha simulada para ${msg.to}`);
    this.sent.push(msg);
  }
}

/** Mailer de SMTP a partir da configuração, ou null quando não há servidor configurado. */
export function smtpMailer(config: Config): Mailer | null {
  if (!config.SMTP_URL) return null;
  const transport = nodemailer.createTransport(config.SMTP_URL);
  return {
    kind: 'smtp',
    async send(msg) {
      await transport.sendMail({ from: config.MAIL_FROM, ...msg });
    },
  };
}
