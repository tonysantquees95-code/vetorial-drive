// Atualização do Vetorial Drive: pergunta ao servidor da Vetorial qual é a versão mais nova e compara com a instalada.
// O app pede a versão de novo logo antes de baixar, para usar o endereço mais recente que o servidor publicar.
import { SERVIDOR } from "./api";

import { validarVersao, type InfoVersao } from "./vetorial-kit/versao.ts";
export type { InfoVersao };
export { haNovaVersao, precisaConferir } from "./vetorial-kit/versao.ts";

/** Número do build (run do CI) gravado no app na hora de compilar. 0 = desenvolvimento/demonstração. */
export const BUILD: number = (() => {
  const bruto = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_BUILD;
  const n = Number(bruto);
  return Number.isInteger(n) && n > 0 ? n : 0;
})();

/** APK aceito (asset atual e variante do nome, na transição). */
const ARQUIVOS_DO_DRIVE = ["VetorialDrive.apk", "vetorial-drive.apk"];
export const TAMANHO_MAXIMO_DA_ATUALIZACAO = 512 * 1024 * 1024;

/** Só aceita o APK publicado neste repositório e com SHA-256 (regra comum do vetorial-kit).
 *  Sem hash ou fora desse endereço, a atualização é recusada (nunca baixa "no escuro"). */
export function versaoValida(v: unknown): InfoVersao | null {
  if (v && typeof v === "object") {
    const tamanho = Number((v as Record<string, unknown>).tamanho) || 0;
    if (tamanho < 0 || tamanho > TAMANHO_MAXIMO_DA_ATUALIZACAO) return null;
  }
  return validarVersao(v, { repos: ["vetorial-drive"], arquivos: ARQUIVOS_DO_DRIVE });
}

export async function procurarVersao(): Promise<InfoVersao> {
  try {
    const r = await fetch(`${SERVIDOR}/atualizacao?app=drive-android`, { cache: "no-store" });
    if (r.ok) { const v = versaoValida(await r.json()); if (v) return v; }
  } catch { /* sem internet */ }
  throw new Error("Não consegui consultar as atualizações agora. Confira a internet e tente de novo.");
}

const CHAVE_ULTIMA = "drive.atualizacao.conferida";
export const ultimaConferencia = (): number => { try { return Number(localStorage.getItem(CHAVE_ULTIMA)) || 0; } catch { return 0; } };
export const marcarConferencia = (): void => { try { localStorage.setItem(CHAVE_ULTIMA, String(Date.now())); } catch { /* confere de novo na próxima */ } };
