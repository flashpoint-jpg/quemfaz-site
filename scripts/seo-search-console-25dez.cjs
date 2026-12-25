'use strict';

// Auditoria Search Console 25/12/2026: impressões sem clique nas páginas
// serviço+cidade perto da 1ª página. Conteúdo local real (bairros, tipos de
// serviço, exemplo de pedido e FAQ) nas 6 páginas alvo, links da home para
// elas e para os hubs de cidade, sem liberar noindex em massa e sem
// redesenhar a home (bloco discreto no rodapé existente).
const fs = require('node:fs');
const path = require('node:path');
const out = path.join(__dirname, '..', 'dist');
const origin = 'https://quemfazservico.com.br';
const escape = v => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sitemap = new Set([...fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8')
  .matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));

const pages = {
  'pedreiro/guarulhos': {
    name: 'Pedreiro em Guarulhos',
    local: 'Pedidos de pedreiro em Guarulhos costumam vir de bairros como Centro, Vila Galvão, Gopouva, Picanço, Bonsucesso, Cumbica, Taboão e Ponte Grande. Informe o bairro e o CEP do imóvel: o deslocamento e o acesso para entrega de material mudam a proposta, principalmente em condomínios com horário restrito para obra.',
    types: ['Alvenaria e levantamento de parede', 'Reboco, chapisco e regularização de parede', 'Pequenos reparos: trinca, infiltração aparente e acabamento', 'Assentamento de piso e revestimento', 'Contrapiso e preparação para reforma de banheiro ou cozinha'],
    example: 'Exemplo de pedido bem descrito: “Reboco de uma parede de 3 m × 2,6 m na Vila Galvão, Guarulhos. Parede já descascada, material por conta do profissional, entulho retirado por mim. Preciso terminar em duas semanas.” Medidas, bairro, quem compra o material e prazo permitem comparar propostas pelo mesmo escopo.',
    faq: [
      ['Como pedir orçamento de pedreiro em Guarulhos?', 'Descreva o serviço, as medidas aproximadas da área, o bairro e quem ficará com o material e o entulho. Publique o pedido grátis e compare as propostas recebidas.'],
      ['O orçamento inclui material?', 'Depende da proposta. Peça que cada profissional separe material e mão de obra para comparar o custo total do mesmo serviço.'],
      ['Preciso informar o bairro?', 'Sim. Bairro e CEP definem deslocamento e acesso para materiais em Guarulhos, e ajudam a receber propostas de quem atende sua região.']
    ]
  },
  'eletricista/santo-andre': {
    name: 'Eletricista em Santo André',
    local: 'Atendimentos de eletricista em Santo André são pedidos em bairros como Centro, Vila Assunção, Jardim, Campestre, Utinga, Santa Terezinha e Parque Novo Oratório. Informe o bairro e o CEP: em prédios, confirme também o horário permitido para serviço e se a portaria exige cadastro do profissional.',
    types: ['Instalação e troca de chuveiro elétrico', 'Tomadas, interruptores e luminárias', 'Disjuntor desarmando e diagnóstico de falha', 'Quadro de distribuição e circuitos novos', 'Instalação de ventilador de teto e exaustor'],
    example: 'Exemplo de pedido bem descrito: “Chuveiro parou de aquecer no Campestre, Santo André. É um chuveiro elétrico comum, já tenho o aparelho novo. Preciso de instalação e teste.” Modelo do aparelho, bairro e se a peça já foi comprada evitam visita sem solução.',
    faq: [
      ['Como pedir orçamento de eletricista em Santo André?', 'Descreva o problema ou a instalação, o bairro e o CEP do imóvel. Publique grátis e compare propostas, confirmando se incluem visita, diagnóstico, materiais e mão de obra.'],
      ['O disjuntor desarma toda hora. O que informar?', 'Diga quando desarma, se afeta um cômodo ou todo o imóvel e se acontece ao ligar algum aparelho. Isso ajuda o eletricista a estimar o diagnóstico.'],
      ['Preciso comprar o material antes?', 'Não necessariamente. Informe no pedido se já tem o aparelho ou peça, ou se prefere que o profissional forneça, para a proposta vir completa.']
    ]
  },
  'diarista/santo-andre': {
    name: 'Diarista em Santo André',
    local: 'Faxinas em Santo André são pedidas em casas e apartamentos de bairros como Centro, Vila Assunção, Jardim, Campestre, Utinga e Santa Terezinha. Informe o bairro, o tamanho do imóvel e se a portaria exige cadastro prévio da diarista.',
    types: ['Faxina de rotina semanal ou quinzenal', 'Faxina pesada de primeira vez', 'Limpeza para mudança ou entrega de imóvel', 'Organização e limpeza interna de armários', 'Passadoria combinada com a diária'],
    example: 'Exemplo de pedido bem descrito: “Apartamento de 2 quartos no Jardim, Santo André, faxina quinzenal às sextas. Produtos de limpeza já tenho em casa. Prioridade: cozinha e banheiros.” Frequência, tamanho e materiais disponíveis definem a diária.',
    faq: [
      ['Como contratar diarista em Santo André pelo Quem Faz?', 'Informe cômodos, tipo de faxina, frequência desejada e bairro. Publique o pedido grátis e compare as propostas recebidas.'],
      ['Preciso fornecer os produtos de limpeza?', 'Combine antes: informe no pedido quais produtos e equipamentos já tem em casa, ou se prefere que a diarista leve.'],
      ['Faxina para mudança é diferente?', 'Sim. Diga se o imóvel estará vazio ou mobiliado e quais áreas precisam de limpeza, como armários vazios, janelas acessíveis e área de serviço.']
    ]
  },
  'diarista/guarulhos': {
    name: 'Diarista em Guarulhos',
    local: 'Pedidos de diarista em Guarulhos vêm de bairros como Centro, Vila Galvão, Gopouva, Picanço, Bonsucesso e Cumbica. Informe o bairro e o CEP: a distância dentro da cidade influencia a disponibilidade e o valor da diária.',
    types: ['Faxina de rotina em casa ou apartamento', 'Faxina pesada e pós-obra leve', 'Limpeza para mudança ou entrega das chaves', 'Limpeza interna de armários e geladeira', 'Passadoria e organização combinadas'],
    example: 'Exemplo de pedido bem descrito: “Casa de 3 quartos em Bonsucesso, Guarulhos, faxina pesada antes da mudança. Imóvel vazio, preciso de cozinha, banheiros e janelas acessíveis.” Estado do imóvel e tarefas extras separadas facilitam comparar propostas.',
    faq: [
      ['Como pedir orçamento de diarista em Guarulhos?', 'Descreva os cômodos, o tipo de faxina, os materiais disponíveis e o bairro. Publique grátis e compare as propostas.'],
      ['A diária inclui passadoria?', 'Só se combinado. Liste passadoria e organização como tarefas separadas no pedido para receber propostas com o mesmo escopo.'],
      ['Por que informar o bairro em Guarulhos?', 'Guarulhos é grande: bairro e CEP ajudam a receber propostas de diaristas que atendem sua região e a combinar o deslocamento.']
    ]
  },
  'manutencao-de-bicicleta/suzano': {
    name: 'Manutenção de bicicleta em Suzano',
    local: 'Revisões e reparos de bicicleta em Suzano são pedidos por quem usa a bike no dia a dia e para lazer, em bairros como Centro, Vila Urupês, Jardim Imperador e Parque Maria Helena. Informe o bairro e se o atendimento precisa ser no local ou se você pode levar a bicicleta à oficina.',
    types: ['Revisão geral e lubrificação', 'Ajuste de marchas e câmbio', 'Regulagem e troca de freios e pastilhas', 'Troca de câmara, pneu e corrente', 'Centragem de roda e aperto geral'],
    example: 'Exemplo de pedido bem descrito: “Bicicleta aro 29 no Centro de Suzano, marcha pulando e freio traseiro fraco. Quero revisão com ajuste de câmbio e freios; peças, se precisar, orçar antes.” Modelo, defeito e se peças entram no orçamento evitam surpresa.',
    faq: [
      ['Como pedir orçamento de manutenção de bicicleta em Suzano?', 'Informe o tipo e o modelo da bicicleta, o defeito ou a revisão desejada e o bairro. Publique grátis e compare propostas.'],
      ['O orçamento inclui peças?', 'Combine antes: peça que a proposta separe diagnóstico, peças e mão de obra.'],
      ['O atendimento é no local ou na oficina?', 'Informe no pedido se precisa de atendimento no local ou se pode levar a bicicleta, e confirme isso na proposta.']
    ]
  },
  'manutencao-de-bicicleta/sao-paulo': {
    name: 'Manutenção de bicicleta em São Paulo',
    local: 'Em São Paulo, pedidos de manutenção de bicicleta vêm de todas as zonas da capital. Informe bairro e CEP: o atendimento pode ser no local ou com retirada, e a distância define quem consegue atender. Para bicicleta elétrica, diga se o serviço é mecânico ou envolve o sistema elétrico.',
    types: ['Revisão geral para uso diário e lazer', 'Ajuste de marchas, câmbio e freios', 'Troca de câmara, pneu, corrente e cassete', 'Centragem de roda e regulagem de cubos', 'Avaliação mecânica de bicicleta elétrica'],
    example: 'Exemplo de pedido bem descrito: “Speed aro 700 na Vila Mariana, São Paulo. Revisão completa com troca de corrente; já tenho a corrente nova. Posso levar a bicicleta.” Modelo, bairro e peças já compradas deixam a proposta direta.',
    faq: [
      ['Como pedir orçamento de manutenção de bicicleta em São Paulo?', 'Informe modelo da bicicleta, defeito ou revisão desejada, bairro e CEP. Publique grátis e compare propostas de quem atende sua região.'],
      ['Vocês atendem bicicleta elétrica?', 'Informe no pedido se o serviço é mecânico ou envolve a assistência elétrica, para receber proposta de quem trabalha com o seu tipo de bicicleta.'],
      ['Preciso levar a bicicleta ou atendem no local?', 'Depende da proposta. Diga no pedido se precisa de atendimento no local ou retirada, e confirme antes de fechar.']
    ]
  }
};

for (const [slug, page] of Object.entries(pages)) {
  const pathname = '/servicos/' + slug + '/';
  const url = origin + pathname;
  if (!sitemap.has(url)) throw new Error('Página alvo fora do sitemap: ' + url);
  const file = path.join(out, pathname, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  if (/name="robots" content="noindex/.test(html)) throw new Error('Página alvo em noindex: ' + url);
  if (html.includes('data-qf-seo-25dez')) continue;
  const faqNode = {
    '@type': 'FAQPage', '@id': url + '#faq',
    mainEntity: page.faq.map(([q, a]) => ({
      '@type': 'Question', name: q,
      acceptedAnswer: { '@type': 'Answer', text: a }
    }))
  };
  const section = '<section data-qf-seo-25dez><h2>' + escape(page.name) + ': bairros e tipos de serviço</h2>' +
    '<p>' + escape(page.local) + '</p><ul>' +
    page.types.map(t => '<li>' + escape(t) + '</li>').join('') + '</ul>' +
    '<p>' + escape(page.example) + '</p>' +
    '<h3>Perguntas frequentes</h3>' +
    page.faq.map(([q, a]) => '<h4>' + escape(q) + '</h4><p>' + escape(a) + '</p>').join('') +
    '<p><a href="#pedido">Publicar pedido grátis</a></p></section>';
  if (!html.includes('<article class="seo-content">')) throw new Error('Estrutura ausente: ' + url);
  html = html.replace('<article class="seo-content">', '<article class="seo-content">' + section);
  // FAQ entra no mesmo @graph existente (um único bloco ld+json por página).
  const schemaMatch = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
  if (!schemaMatch) throw new Error('Schema ausente: ' + url);
  const graph = JSON.parse(schemaMatch[1]);
  if (!Array.isArray(graph['@graph'])) throw new Error('Schema sem @graph: ' + url);
  graph['@graph'].push(faqNode);
  html = html.replace(schemaMatch[0], '<script type="application/ld+json">' +
    JSON.stringify(graph).replace(/</g, '\\u003c') + '</script>');
  fs.writeFileSync(file, html);
}

// Links da home: bloco discreto no rodapé estático existente, sem mudar
// ordem nem título das seções. Âncora exata serviço+cidade + hubs de cidade.
const homeLinks = [
  ['/servicos/eletricista/santo-andre/', 'Eletricista em Santo André'],
  ['/servicos/pedreiro/guarulhos/', 'Pedreiro em Guarulhos'],
  ['/servicos/diarista/santo-andre/', 'Diarista em Santo André'],
  ['/servicos/diarista/guarulhos/', 'Diarista em Guarulhos'],
  ['/servicos/manutencao-de-bicicleta/suzano/', 'Manutenção de bicicleta em Suzano'],
  ['/servicos/manutencao-de-bicicleta/sao-paulo/', 'Manutenção de bicicleta em São Paulo'],
  ['/servicos/', 'Todos os serviços'],
  ['/servicos/cidades/santo-andre/', 'Serviços em Santo André'],
  ['/servicos/cidades/guarulhos/', 'Serviços em Guarulhos'],
  ['/servicos/cidades/sao-bernardo-do-campo/', 'Serviços em São Bernardo do Campo'],
  ['/servicos/cidades/sao-paulo/', 'Serviços em São Paulo'],
  ['/servicos/cidades/suzano/', 'Serviços em Suzano']
];
for (const [href] of homeLinks) {
  if (!sitemap.has(origin + href)) throw new Error('Link da home fora do sitemap: ' + href);
}
const homeFile = path.join(out, 'index.html');
let home = fs.readFileSync(homeFile, 'utf8');
if (!home.includes('data-qf-seo-25dez')) {
  const nav = '<nav data-qf-seo-25dez aria-label="Serviços mais pedidos" ' +
    'style="display:flex;flex-wrap:wrap;gap:8px 16px;margin:14px 0 4px;font-size:13px;line-height:1.5">' +
    homeLinks.map(([href, label]) => '<a href="' + href + '">' + escape(label) + '</a>').join('') + '</nav>';
  const marker = '<small>Quem Faz Serviços — a plataforma';
  if (!home.includes(marker)) throw new Error('Rodapé da home não encontrado para links SEO');
  home = home.replace(marker, nav + marker);
  fs.writeFileSync(homeFile, home);
  // Rodapé renderizado: qf-rodape-1812.js traz a mesma coluna de links.
}

console.log('SEO 25/12: ' + Object.keys(pages).length + ' páginas locais reforçadas e links da home publicados.');
