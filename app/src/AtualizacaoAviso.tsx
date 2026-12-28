import { useMemo } from "react";
import { baixarAtualizacao, instalarBaixada, progressoAtualizacao } from "./nativo";
import { procurarVersao, type InfoVersao } from "./atualizacao";
import { AvisoAtualizacao, type MotorDeAtualizacao } from "./vetorial-kit/react.tsx";

/**
 * Atualização no padrão da suíte (vetorial-kit): avisa da versão nova, mostra a barra do download e deixa a pessoa escolher a hora de instalar.
 * `baixarSozinho`: começa a baixar assim que aparece (ajuste "Atualizar sozinho"); a instalação continua sendo escolha da pessoa.
 */
export function AtualizacaoAviso({ nova, baixarSozinho }: { nova: InfoVersao; baixarSozinho: boolean }) {
  const motor = useMemo<MotorDeAtualizacao>(() => ({
    podeAtualizar: true,
    baixar: async () => {
      // o link do GitHub é temporário: pede um novo logo antes de baixar
      const atual = await procurarVersao().catch(() => nova);
      await baixarAtualizacao(atual.url, atual.sha256, atual.tamanho);
    },
    progresso: async () => {
      const p = await progressoAtualizacao();
      return { estado: p.estado === "parada" ? "baixando" : p.estado, feitos: p.feitos, total: p.total, erro: p.erro };
    },
    instalar: () => instalarBaixada(),
    avisoInstalar: "O Android vai pedir a sua confirmação.",
  }), [nova]);
  return <AvisoAtualizacao app="Drive" nova={nova} motor={motor} baixarSozinho={baixarSozinho} />;
}
