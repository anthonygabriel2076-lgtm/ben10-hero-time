/**
 * BEN 10 - HERO TIME! — DADOS DA FASE E DOSSIÊ PESQUISADO DO CHAMA
 */

export const CHAMA_STAGE = {
  id: 'chama',
  stageTitle: 'Floresta em Brasas',
  stageSubtitle: 'Fase 01 • Setor Yosemite',
  location: 'Floresta Nacional de Yosemite',
  threat: 'Drones de Vilgax',
  /** História original inventada no espírito da série clássica de 2005 */
  storyTitle: 'Operação: Primeiro Despertar',
  storyParagraphs: [
    'Na primeira noite das férias de verão com o Vô Max e a Gwen, um meteoro esmeralda rasga o céu de Yosemite e aterrissa na clareira próxima ao acampamento. Ao investigar a cratera, Ben encontra o Omnitrix — que se prende instantaneamente ao seu pulso.',
    'Sem saber ainda o alcance do dispositivo, Ben ativa sua primeira transformação e desperta como o Chama. O pulso térmico libera um sinal energético que atrai drones batedores de Vilgax escondidos na órbita da Terra, enquanto focos de incêndio ameaçam cercar a Lata-Velha.',
    'Agora é hora de virar herói: domine o calor vulcânico do Chama, contenha as chamas da floresta e intercepte o robô caçador enviado para tomar o Omnitrix.'
  ],
  difficulties: [
    {
      id: 'recruta',
      label: 'Recruta',
      tag: 'Fácil',
      description: 'Recarga rápida do Omnitrix e patrulhas mais leves para conhecer o terreno.',
      metrics: { charge: 'Rápida', drones: 'Leves', bonus: '1.0x XP' },
      env: {
        title: 'Estrela Pyros • Superfície Estável',
        sub: 'Atmosfera calma • Baixa atividade vulcânica',
        status: 'Normal',
        temp: '1.800 K',
        fxMode: 'chama_calm'
      }
    },
    {
      id: 'heroi',
      label: 'Herói',
      tag: 'Normal',
      description: 'Experiência equilibrada da campanha clássica com drones e incêndios ativos.',
      metrics: { charge: 'Padrão', drones: 'Normais', bonus: '1.5x XP' },
      env: {
        title: 'Estrela Pyros • Calor em Elevação',
        sub: 'Chamas solares subindo • Magma em atividade',
        status: 'Aquecendo',
        temp: '4.200 K',
        fxMode: 'chama_heating'
      }
    },
    {
      id: 'mestre',
      label: 'Mestre do Omnitrix',
      tag: 'Difícil',
      description: 'Drones reforçados, menor janela de transformação e máximo desafio tático.',
      metrics: { charge: 'Reduzida', drones: 'Elite', bonus: '2.5x XP' },
      env: {
        title: 'Estrela Pyros • ALERTA DE ERUPÇÃO!',
        sub: 'Gêiseres de plasma ativos • Tempestade vulcânica total',
        status: 'ERUPÇÃO!',
        temp: '9.500 K',
        fxMode: 'chama_eruption'
      }
    }
  ]
};

/** Resumo, história, poderes e curiosidades pesquisados sobre o Chama (Heatblast — Ben 10 Clássico) */
export const CHAMA_LORE = {
  name: 'Chama',
  originalName: 'Heatblast',
  species: 'Pyronita',
  homeworld: 'Estrela Pyros',
  firstAppearance: 'Ep. 01 — "E Então Eram 10"',
  bio:
    'Chama é a amostra de DNA do Omnitrix de um Pyronita, uma espécie alienígena humanoide baseada em plasma originária de Pyros — uma estrela em pleno funcionamento. Foi a primeira transformação utilizada por Ben Tennyson em toda a série clássica. Seu corpo é formado por um interior de plasma solar incandescente protegido por placas de rocha vulcânica marrom-avermelhada, com o símbolo do Omnitrix acoplado ao peito.',
  pyrosWorld:
    'Pyros não é um planeta comum, mas uma estrela ativa coberta por mares de plasma solar, erupções constantes e ilhas de crosta vulcânica flutuante. É desse ambiente extremo que nasce a resistência térmica quase absoluta dos Pyronitas.',
  powers: [
    {
      title: 'Pirocinese Avançada',
      detail: 'Gera, molda e projeta fogo e calor extremo em bolas de fogo, jatos contínuos, discos flamejantes, paredes defensivas e tornados de chamas.'
    },
    {
      title: 'Absorção de Fogo e Calor',
      detail: 'Consegue sugar incêndios inteiros ao redor, apagando focos de fogo e canalizando a energia térmica de volta ao próprio corpo.'
    },
    {
      title: 'Voo e Geocinese Limitada',
      detail: 'Impulsiona-se como um foguete com jatos de chama ou canaliza calor através de rochas para surfar pelos ares sobre uma prancha de pedra flamejante.'
    },
    {
      title: 'Força, Durabilidade e Imunidade',
      detail: 'Possui força e resistência muito superiores às humanas, sendo imune a fogo, magma e temperaturas congelantes extremas.'
    }
  ],
  weaknesses: [
    {
      title: 'Água e Extintores',
      detail: 'Exposição intensa a grandes volumes de água ou espuma extintora apaga temporariamente suas chamas até que seu corpo volte a aquecer.'
    },
    {
      title: 'Predador Natural (Siridozer)',
      detail: 'O Siridozer (Crabdozer), criatura que orbita Pyros, possui carapaça à prova de fogo capaz de anular os ataques diretos de um Pyronita.'
    },
    {
      title: 'Calor Descontrolado',
      detail: 'Deixa pegadas carbonizadas e pode incendiar objetos inflamáveis ao redor se não controlar a própria radiação térmica.'
    }
  ],
  trivia:
    'Curiosidade clássica: No episódio "Efeitos Colaterais", quando Ben pega um resfriado humano, os poderes do Chama sofrem uma inversão total — suas chamas ficam azuis e sua pirocinese se transforma em criocinese, permitindo disparar raios e esferas de gelo!'
};
