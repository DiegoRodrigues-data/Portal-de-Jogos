// Fila de telemetria (provisória: completada com o envio para a API).
import type { SessionInput } from '@portal/shared';

export function recordSession(s: SessionInput) {
  console.info('[telemetria]', s);
}
