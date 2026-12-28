// "O que há de novo": a tela que aparece depois de uma atualização.
// REGRA: toda mudança que altere o que o app faz ou como se usa (função nova, melhoria de fluxo, correção) ganha uma linha AQUI,
// com id = o maior id + 1. A tela mostra só o que a pessoa ainda não viu, então não depende do número da versão.
import { ROTULO_NOVIDADE, novasDesde as novasDoKit, registroDeNovidades, ultimoId as ultimoDoKit, type Novidade, type TipoNovidade } from "./vetorial-kit/novidades.ts";
export type { Novidade, TipoNovidade };

export const NOVIDADES: Novidade[] = [
  { id: 1, data: "2026-11-14", tipo: "novo", titulo: "Apresentação e novidades", texto: "Na primeira abertura o Drive mostra o que faz, explica o que usa do aparelho e pede o aceite dos termos. Depois de cada atualização, esta tela conta o que mudou." },
  { id: 2, data: "2026-11-18", tipo: "correcao", titulo: "Nomes de arquivo compridos", texto: "Arquivos com nome muito grande não empurram mais a tela para o lado no celular: o nome aparece cortado com reticências e os botões continuam no lugar. A tela de novidades também rola quando precisa." },
  { id: 3, data: "2026-11-18", tipo: "melhoria", titulo: "Botões mais fáceis de tocar", texto: "Os botões de fechar, pular e ver mais ficaram maiores, para acertar com o dedo sem errar." },
  { id: 4, data: "2026-11-18", tipo: "melhoria", titulo: "Drive com a cara da Vetorial", texto: "O Drive ficou mais bonito e moderno: abas Arquivos, Enviar e Ajustes, ícone por tipo de arquivo, anel com o espaço usado e botões grandes para tocar com uma mão. Ganhou ícone novo, uma nuvem com o V da marca." },
  { id: 5, data: "2026-11-18", tipo: "novo", titulo: "Personalizar e atualizar", texto: "Em Ajustes você escolhe a cor, o formato dos botões e o estilo dos ícones, como nos outros apps. O Drive também avisa quando há versão nova, baixa com a barra de andamento e você toca para instalar." },
  { id: 6, data: "2026-11-21", tipo: "novo", titulo: "Feedback e relato de erros", texto: "Em Ajustes › Sobre o Vetorial Drive você encontra Enviar feedback e Reportar um erro: conte o que achou, avise quando algo não funcionou e responda uma pesquisa rápida de 1 minuto. O Vetorial Drive está em fase de testes (beta) e cada relato ajuda a melhorar." },
  { id: 7, data: "2026-12-11", tipo: "correcao", titulo: "Download mais seguro", texto: "Ao terminar de baixar, o Drive agora só salva o arquivo em Downloads e não abre nada sozinho: você abre quando quiser. No navegador, arquivos muito grandes ganham um aviso em vez de travar a aba, e a atualização do app só é baixada do endereço oficial, com conferência de integridade (SHA-256) obrigatória." },
  { id: 8, data: "2026-12-26", tipo: "melhoria", titulo: "Telas no padrão da suíte", texto: "O aviso de atualização, com a barra do download, e esta tela de novidades agora são os mesmos de todos os apps da Vetorial Tech, com as cores do tema que você escolheu. A conferência do arquivo (SHA-256) continua obrigatória antes de instalar." },
];

export const ROTULO = ROTULO_NOVIDADE;
export const ultimoId = (lista: Novidade[] = NOVIDADES): number => ultimoDoKit(lista);
/** O que a pessoa ainda não viu, da mais nova para a mais antiga. */
export const novasDesde = (visto: number, lista: Novidade[] = NOVIDADES): Novidade[] => novasDoKit(visto, lista);

// a chave antiga continua, para ninguém ver a lista inteira de novo depois desta versão
const registro = registroDeNovidades("drive.novidades.vistas", NOVIDADES);
/** null = nunca guardou (primeira instalação: a apresentação já explica tudo, então não mostra o histórico). */
export const lerVisto = (): number | null => registro.lerVisto();
export const marcarVisto = (id: number = ultimoId()): void => registro.marcarVisto(id);
