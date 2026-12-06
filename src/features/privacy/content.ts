/** Who answers for the site. Still to be provided by the owner; shown as pending until then. */
export const CONTROLLER = "[responsável pela Achadou — a definir]";
export const CONTACT = "[e-mail de contato — a definir]";
export const UPDATED = "5 de dezembro de 2026";

export interface LegalSection {
  title: string;
  body: string[];
}

export const PRIVACY: LegalSection[] = [
  {
    title: "Quem trata os dados",
    body: [`${CONTROLLER}. Pedidos sobre os seus dados: ${CONTACT}.`],
  },
  {
    title: "O que a Achadou não pede",
    body: [
      "Visitantes não criam conta, não informam nome, e-mail ou telefone e não pagam nada aqui. As compras acontecem nas lojas de destino, que têm as suas próprias políticas.",
    ],
  },
  {
    title: "O que é registrado, só com a sua permissão",
    body: [
      "Se você aceitar Estatísticas: as páginas abertas, as palavras buscadas, os cliques em produtos e lojas, o tipo de aparelho e o site de onde você veio. Cada visita recebe um código aleatório que some quando você fecha a aba.",
      "E-mails, links e sequências longas de números digitados na busca são apagados antes de qualquer registro. O endereço de internet (IP) não é guardado nesses registros.",
      "Base legal: consentimento. Os registros são apagados depois de 13 meses.",
    ],
  },
  {
    title: "O que é necessário para o site funcionar",
    body: [
      "Para evitar abusos, o servidor conta quantos acessos seguidos chegam de cada conexão. Para isso o endereço IP é transformado em um código que muda todo dia e não pode ser revertido; os contadores são apagados em até um dia. Base legal: legítimo interesse na segurança do serviço.",
      "A sua escolha de privacidade fica guardada no seu próprio aparelho.",
    ],
  },
  {
    title: "Serviços de terceiros",
    body: [
      "Hospedagem e banco de dados: Lovable. As fontes do site são carregadas do Google Fonts, que recebe o seu endereço IP ao entregá-las.",
      "Administradores entram com conta Google ou Lovable; o e-mail deles é tratado para controlar o acesso ao painel.",
    ],
  },
  {
    title: "Seus direitos",
    body: [
      `Você pode pedir confirmação, acesso, correção ou eliminação de dados e revogar o consentimento a qualquer momento em "Preferências de privacidade", no rodapé, ou pelo contato ${CONTACT}.`,
    ],
  },
];

export const COOKIES: LegalSection[] = [
  {
    title: "Estritamente necessários",
    body: [
      "achadou-consent (armazenamento local do aparelho): guarda a sua escolha de privacidade e a versão desta política. Fica até você limpar os dados do navegador. Não depende de consentimento.",
      "Sessão de administrador (armazenamento local): mantém o acesso de quem administra o painel. Só existe depois do login.",
    ],
  },
  {
    title: "Estatísticas (só se você aceitar)",
    body: [
      "achadou-session (armazenamento da aba): um código aleatório da visita, o site de origem e os parâmetros de campanha do link. Apagado ao fechar a aba ou ao recusar.",
      "Finalidade: saber quais páginas, buscas e produtos interessam. Base legal: consentimento. Guardado por 13 meses no banco de dados da Achadou, sem repasse a terceiros.",
    ],
  },
  {
    title: "Preferências e marketing",
    body: ["A Achadou não usa tecnologias dessas categorias."],
  },
  {
    title: "Como mudar de ideia",
    body: ['Abra "Preferências de privacidade" no rodapé de qualquer página. Recusar não muda nada na navegação.'],
  },
];

export const TERMS: LegalSection[] = [
  {
    title: "O que é a Achadou",
    body: [
      "Uma vitrine que reúne produtos, cursos e ofertas de outras lojas. A Achadou não vende, não cobra, não entrega e não presta atendimento sobre os produtos.",
    ],
  },
  {
    title: "Preços e disponibilidade",
    body: [
      "Preços e condições mostrados aqui são informativos e podem mudar sem aviso. Vale sempre o que estiver na loja de destino no momento da compra.",
    ],
  },
  {
    title: "Compras, trocas e garantias",
    body: ["São tratadas diretamente com a loja ou o produtor onde a compra foi feita."],
  },
  {
    title: "Uso do site",
    body: [
      "Não é permitido usar meios automatizados para sobrecarregar o site, copiar a vitrine em massa ou tentar acessar áreas restritas. Acessos abusivos podem ser limitados.",
    ],
  },
  {
    title: "Contato",
    body: [`${CONTROLLER} — ${CONTACT}.`],
  },
];

export const AFFILIATES: LegalSection[] = [
  {
    title: "Como a Achadou se mantém",
    body: [
      "Os botões de oferta levam a lojas e plataformas parceiras por links de afiliado. Se você comprar por um desses links, a Achadou pode receber uma comissão da loja.",
    ],
  },
  {
    title: "O que isso muda para você",
    body: [
      "Nada no preço: você paga o mesmo valor que pagaria indo direto à loja. A loja de destino pode usar os próprios cookies para reconhecer a indicação.",
    ],
  },
  {
    title: "O que a Achadou enxerga",
    body: [
      "Com a sua permissão de Estatísticas, apenas que um link foi clicado. A Achadou não recebe dados da sua compra, do seu pagamento ou do seu cadastro na loja.",
    ],
  },
];
