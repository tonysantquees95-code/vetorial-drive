import type { NomeIcone } from "./icones";
import { guardaLocal } from "./vetorial-kit/armazenamento.ts";
import { registroDoGuia } from "./vetorial-kit/boasvindas.ts";
// Primeira abertura: conhecer as funções, entender o que o app usa do aparelho e aceitar os termos.
// Mudou o texto dos termos: suba VERSAO_DOS_TERMOS e a pessoa aceita de novo.
export const VERSAO_DOS_TERMOS = 2;
const CHAVE_TERMOS = "drive.termos";
const CHAVE_TOUR = "drive.tour";

export interface PassoDoTour { icone: NomeIcone; titulo: string; texto: string; como?: string[] }

export const TOUR: PassoDoTour[] = [
  { icone: "nuvem", titulo: "Bem-vindo ao Vetorial Drive", texto: "Seus documentos e ROMs na nuvem, disponíveis nos apps da Vetorial Tech.", como: ["Passe as telas para conhecer as funções.", "Você pode rever esta apresentação em Ajustes › Sobre o Vetorial Drive."] },
  { icone: "enviar", titulo: "Enviar arquivos", texto: "Escolha arquivos do aparelho e envie para a sua nuvem, na pasta que quiser.", como: ["Abra a aba Enviar e escolha o arquivo.", "O app sugere a pasta certa (por exemplo, a do console de uma ROM)."] },
  { icone: "baixar", titulo: "Baixar para o aparelho", texto: "Baixe qualquer arquivo de volta ao aparelho; ele fica salvo em Downloads e você abre quando quiser, com o app que preferir.", como: ["O andamento aparece na tela e dá para cancelar.", "O Drive não abre o arquivo sozinho ao terminar de baixar."] },
  { icone: "jogo", titulo: "Junto com o RoyalHub", texto: "O RoyalHub usa estes mesmos arquivos: o que você guarda aqui aparece lá.", como: ["O espaço usado e o limite por arquivo ficam sempre à vista."] },
  { icone: "paleta", titulo: "Do seu jeito", texto: "Em Ajustes › Personalizar você muda a cor, o formato dos botões e o estilo dos ícones, igual aos outros apps da Vetorial." },
  { icone: "atualizar", titulo: "Sempre atualizado", texto: "O Drive avisa quando há versão nova, baixa com a barra de andamento e você toca para instalar.", como: ["Em Ajustes dá para ligar o “Atualizar sozinho”."] },
  { icone: "cadeado", titulo: "Só você vê", texto: "Os arquivos ficam ligados ao seu Vetorial ID. Ninguém mais tem acesso ao que está aqui." },
];

export const PERMISSOES: { icone: NomeIcone; titulo: string; texto: string }[] = [
  { icone: "nuvem", titulo: "Internet", texto: "Para enviar e baixar os arquivos da sua nuvem. O Android libera sozinho." },
  { icone: "arquivos", titulo: "Escolher arquivos", texto: "Quando você toca em Enviar, o Android abre o seletor de arquivos. O Drive só enxerga o arquivo que você escolher: ele não vasculha o aparelho." },
  { icone: "baixar", titulo: "Salvar downloads", texto: "Os arquivos baixados vão para a pasta de Downloads do aparelho. O Drive não abre nada sozinho: você abre depois, no app que escolher." },
  { icone: "atualizar", titulo: "Instalar a atualização do Drive", texto: "Só quando você baixar uma versão nova, o Android pede para liberar “Instalar apps desconhecidos” para o Drive. Serve apenas para atualizar o próprio Drive, e a instalação sempre depende do seu toque." },
];

export const TERMOS: { titulo: string; texto: string }[] = [
  { titulo: "1. O que é o Drive", texto: "O Vetorial Drive guarda seus arquivos na nuvem da Vetorial Tech, ligados ao seu Vetorial ID. Nesta fase ele está em testes (beta): pode ter erros e mudar sem aviso." },
  { titulo: "2. Seus arquivos", texto: "Envie apenas arquivos que você tem o direito de guardar. É proibido guardar conteúdo ilegal ou que viole direitos de outras pessoas. A conta pode ser bloqueada em caso de abuso." },
  { titulo: "3. Privacidade", texto: "Só a sua conta acessa os seus arquivos. A Vetorial Tech não os usa para outro fim além de guardá-los e entregá-los a você e aos apps da suíte que você usa, como o RoyalHub." },
  { titulo: "4. Espaço e limites", texto: "Há um limite de espaço e de tamanho por arquivo, sempre mostrado na tela inicial. Os limites podem mudar." },
  { titulo: "5. Garantias", texto: "O Drive é oferecido como está. Mantenha uma cópia do que é importante: a Vetorial Tech não se responsabiliza por perda de arquivos." },
  { titulo: "6. Mudanças", texto: "Estes termos podem mudar. Quando mudarem, o Drive pede que você aceite de novo antes de continuar." },
];

// guarda e registro do guia vêm do vetorial-kit; as chaves continuam as mesmas, para ninguém ver a apresentação de novo
const guia = registroDoGuia(CHAVE_TOUR, 1);
export const termosAceitos = (): boolean => guardaLocal.ler(CHAVE_TERMOS) === String(VERSAO_DOS_TERMOS);
export const aceitarTermos = (): void => guardaLocal.gravar(CHAVE_TERMOS, String(VERSAO_DOS_TERMOS));
export const tourVisto = (): boolean => !guia.precisaMostrar();
export const marcarTourVisto = (): void => guia.concluir();
/** Precisa mostrar a apresentação (tour + permissões + termos) antes de usar? */
export const precisaApresentar = (): boolean => !termosAceitos() || !tourVisto();
