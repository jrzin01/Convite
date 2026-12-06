/**
 * ============================================================
 * CONFIGURAÇÃO CENTRAL DO CONVITE
 * Edite apenas este arquivo para personalizar todo o site.
 * ============================================================
 */
const CONFIG = {
  web3formsKey: "8ae5cb51-b209-4349-95fe-a5a1082a7203",
  // Nomes principais
  nomeGarota: "Lohanna",
  nomeRemetente: "Jefinho",

  // Textos do convite inicial
  saudacaoInicial: "Olá, {nomeGarota}!",
  subtituloConvite: "Tenho uma pergunta especial para você...",
  mensagemConvite: "Você aceitaria sair comigo?",
  textoBotaoSim: "SIM",
  textoBotaoNao: "NÃO",

  // Mensagem após clicar em SIM
  mensagemAceitou: "Aeee! Você não irá se arrepender!♥️🫶🏾",
  subtituloAceitou: "Vamos planejar esse momento juntos...",

  // Mensagens aleatórias exibidas quando ela tentar clicar em NÃO
  mensagensNao: [
    "Tem certeza disso?",
    "Acho que você clicou errado!",
    "Que tal reconsiderar?",
    "O outro botão parece melhor...",
    "Não desista tão facilmente!",
    "Essa opção está indisponível hoje.",
    "Olha o SIM logo ali do lado..."
  ],

  // Etapa 1: Escolha do horário
  horario: {
    titulo: "Primeiro, preciso saber: qual horário você estará disponível?",
    opcoes: [
      { id: "manha", label: "Manhã", detalhe: "Um começo de dia leve" },
      { id: "tarde", label: "Tarde", detalhe: "Aproveitar a luz do dia" },
      { id: "noite", label: "Noite", detalhe: "Clima acolhedor e especial" },
      { id: "flexivel", label: "Tenho disponibilidade flexível.", detalhe: "Podemos alinhar o melhor momento" }
    ],
    labelHorarioEspecifico: "Deseja informar um horário específico? (opcional)",
    placeholderHorarioEspecifico: "Ex: 19h30 ou após as 18h"
  },

  // Etapa 2: Escolha do dia
  dia: {
    titulo: "E qual dia seria perfeito para nosso encontro?",
    opcaoFlexivel: "Você pode escolher o dia."
  },

  // Etapa 3: Tipo de encontro
  tipoEncontro: {
    titulo: "Que tipo de encontro combina mais com você?",
    opcoes: [
      {
        id: "jantar",
        titulo: "Jantar em um lugar especial.",
        descricao: "Boa gastronomia, conversa tranquila e clima intimista."
      },
      {
        id: "ar-livre",
        titulo: "Passeio ao ar livre.",
        descricao: "Caminhar sem pressa, apreciar a paisagem e conversar."
      },
      {
        id: "cafe",
        titulo: "Café e boas conversas.",
        descricao: "Um ambiente charmoso para nos conhecermos ainda melhor."
      },
      {
        id: "divertido",
        titulo: "Um passeio divertido.",
        descricao: "Algo leve, descontraído e cheio de boas risadas."
      },
      {
        id: "surpresa",
        titulo: "Surpreenda-me!",
        descricao: "Pode deixar que eu cuido de cada detalhe para você."
      }
    ]
  },

  // Etapa 4: Pergunta personalizada
  observacoes: {
    titulo: "Tem alguma coisa que deixaria esse encontro ainda mais especial?",
    subtitulo: "Alguma comida favorita, preferência de lugar, música ou detalhe que você goste...",
    placeholder: "Escreva aqui suas preferências (opcional)...",
    textoBotaoConfirmar: "Confirmar minhas escolhas"
  },

  // Etapa 5: Tela de confirmação / resumo
  resumo: {
    titulo: "Temos um encontro sendo planejado!",
    labels: {
      dia: "Dia escolhido",
      horario: "Horário disponível",
      tipo: "Tipo de encontro",
      observacoes: "Observações especiais"
    },
    semObservacoes: "Nenhuma observação adicional informada.",
    mensagemFinal: "Agora só falta chegar o grande dia. Prometo fazer valer a pena!",
    assinatura: "Com carinho, {nomeRemetente}"
  }
};
