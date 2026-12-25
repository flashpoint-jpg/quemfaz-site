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
  },
  'limpeza-de-sofa/sao-bernardo-do-campo': {
    name: 'Limpeza e higienização de sofá em São Bernardo do Campo',
    local: 'Higienização de sofá em São Bernardo do Campo é pedida em bairros como Centro, Rudge Ramos, Paulicéia, Baeta Neves, Assunção e Jordanópolis. Informe o bairro e o CEP: o atendimento é no local e o acesso ao prédio ou casa entra na proposta.',
    types: ['Higienização de sofá retrátil e de canto', 'Limpeza de sofá de tecido, suede e linho', 'Remoção de manchas, odor e pelos de animais', 'Higienização de poltronas e cadeiras estofadas', 'Limpeza de colchão e tapete no mesmo pedido'],
    example: 'Exemplo de pedido bem descrito: “Sofá retrátil de 3 lugares no Rudge Ramos, São Bernardo. Tecido suede, manchas de uso e odor de cachorro. Quero higienização completa.” Lugares, tecido, manchas e bairro permitem orçar sem visita prévia.',
    faq: [
      ['Como pedir higienização de sofá em São Bernardo do Campo?', 'Informe número de lugares, tecido, manchas e bairro. Publique o pedido grátis e compare propostas de limpeza de sofá na cidade.'],
      ['Quanto tempo leva para secar?', 'Depende do tecido e da ventilação do ambiente. Pergunte na proposta a previsão de secagem e quando o sofá poderá ser usado.'],
      ['Limpeza e higienização de sofá são a mesma coisa?', 'Na prática, os pedidos usam os dois termos para lavagem profunda do estofado. Descreva manchas, odor e tecido para a proposta cobrir o que você precisa.']
    ]
  },
  'limpeza-de-sofa/santo-andre': {
    name: 'Limpeza e higienização de sofá em Santo André',
    local: 'Pedidos de higienização de sofá em Santo André vêm de bairros como Centro, Vila Assunção, Jardim, Campestre, Utinga e Santa Terezinha. Informe bairro, andar e se há elevador: os equipamentos sobem para o atendimento no local.',
    types: ['Higienização de sofá de tecido e suede', 'Limpeza de sofá retrátil e chaise', 'Tratamento de manchas e odor', 'Higienização de poltronas, puffs e cadeiras', 'Limpeza de tapetes e colchões'],
    example: 'Exemplo de pedido bem descrito: “Sofá de 2 lugares em tecido no Campestre, Santo André, apartamento com elevador. Manchas antigas no assento.” Tecido, lugares e acesso definem a proposta.',
    faq: [
      ['Como pedir limpeza de sofá em Santo André?', 'Descreva o sofá, o tecido, as manchas e o bairro. Publique grátis e compare propostas de higienização em Santo André.'],
      ['Preciso tirar o sofá de casa?', 'Não: a higienização costuma ser feita no local. Informe acesso, andar e espaço para os equipamentos.'],
      ['O preço é por sofá ou por lugar?', 'Varia por profissional. Informe lugares e medidas no pedido e confirme na proposta se o valor cobre a peça toda.']
    ]
  },
  'limpeza-de-sofa/maua': {
    name: 'Limpeza e higienização de sofá em Mauá',
    local: 'Higienização de sofá em Mauá é pedida em bairros como Centro, Vila Bocaina, Jardim Zaíra, Parque São Vicente e Vila Assis Brasil. Informe o bairro e o CEP para receber propostas de quem atende sua região.',
    types: ['Lavagem e higienização de sofá de tecido', 'Limpeza de sofá retrátil e de canto', 'Remoção de odor, pelos e manchas', 'Higienização de poltronas e cadeiras estofadas', 'Limpeza de colchão no mesmo atendimento'],
    example: 'Exemplo de pedido bem descrito: “Sofá de canto de 5 lugares no Jardim Zaíra, Mauá. Quero higienização completa antes da mudança.” Lugares, formato e prazo ajudam a comparar propostas.',
    faq: [
      ['Como pedir higienização de sofá em Mauá?', 'Informe lugares, tecido, manchas e bairro. Publique o pedido grátis e compare propostas.'],
      ['Atendem em apartamento?', 'Informe andar, elevador e horários permitidos pelo condomínio para o profissional confirmar o atendimento.'],
      ['Posso incluir colchão e tapete?', 'Sim: liste cada peça no pedido para a proposta vir com o conjunto completo.']
    ]
  },
  'diarista/sao-paulo': {
    name: 'Diarista em São Paulo',
    local: 'Em São Paulo, pedidos de diarista vêm de todas as zonas da capital. Informe bairro e CEP do imóvel: a distância define disponibilidade e valor da diária. Em prédios, confirme se a portaria exige cadastro prévio.',
    types: ['Faxina de rotina semanal ou quinzenal', 'Faxina pesada e de primeira vez', 'Limpeza para mudança ou entrega de imóvel', 'Organização e limpeza interna de armários', 'Passadoria combinada com a diária'],
    example: 'Exemplo de pedido bem descrito: “Apartamento de 2 quartos na Vila Mariana, São Paulo, faxina quinzenal. Produtos já tenho em casa; prioridade cozinha e banheiros.” Bairro, tamanho e frequência definem a diária.',
    faq: [
      ['Como contratar diarista em São Paulo pelo Quem Faz?', 'Informe cômodos, tipo de faxina, frequência e bairro. Publique grátis e compare propostas de diaristas da sua região.'],
      ['Por que o CEP importa em São Paulo?', 'A capital é grande: bairro e CEP ajudam a receber propostas de quem atende perto do imóvel.'],
      ['Preciso fornecer produtos de limpeza?', 'Combine antes e informe no pedido o que já tem em casa.']
    ]
  },
  'diarista': {
    name: 'Diarista perto de você',
    local: 'Publique seu pedido de diarista informando cidade, bairro e CEP do imóvel. Atendemos pedidos no ABC Paulista, Guarulhos, São Paulo e outras regiões com profissionais cadastrados: a cobertura é confirmada pelo CEP no formulário.',
    types: ['Faxina de rotina em casa ou apartamento', 'Faxina pesada e pós-obra leve', 'Limpeza para mudança ou entrega das chaves', 'Organização e limpeza interna de armários', 'Passadoria combinada com a diária'],
    example: 'Exemplo de pedido bem descrito: “Apartamento de 3 quartos, faxina semanal às quintas, produtos em casa, prioridade cozinha e banheiros.” Cidade, tamanho, frequência e materiais definem a diária.',
    faq: [
      ['Como contratar uma diarista pelo Quem Faz?', 'Descreva o imóvel, o tipo de faxina, a frequência e o CEP. Publique o pedido grátis e compare as propostas recebidas.'],
      ['Em quais cidades há diarista?', 'Há profissionais cadastrados no ABC, Guarulhos, São Paulo e outras regiões. Informe o CEP no pedido para confirmar a cobertura do seu endereço.'],
      ['Faxina comum ou pesada: qual pedir?', 'Rotina de manutenção é faxina comum. Primeira vez, pós-obra ou mudança pedem faxina pesada: descreva o estado do imóvel.']
    ]
  },
  'limpeza-de-sofa': {
    name: 'Limpeza e higienização de sofá',
    local: 'Peça limpeza e higienização de sofá informando cidade, bairro e CEP. Há atendimento no ABC Paulista, São Paulo e regiões com profissionais cadastrados; a cobertura do seu endereço é confirmada pelo CEP no formulário.',
    types: ['Higienização de sofá de tecido, suede e linho', 'Limpeza de sofá retrátil, de canto e chaise', 'Remoção de manchas, odor e pelos de animais', 'Higienização de poltronas e cadeiras estofadas', 'Limpeza de colchões e tapetes'],
    example: 'Exemplo de pedido bem descrito: “Sofá retrátil de 3 lugares, tecido suede, manchas de uso. Quero higienização completa no local.” Lugares, tecido e manchas permitem orçar sem visita prévia.',
    faq: [
      ['Como pedir higienização de sofá pelo Quem Faz?', 'Informe lugares, tecido, manchas, cidade e CEP. Publique o pedido grátis e compare propostas.'],
      ['Limpeza de sofá e higienização são o mesmo serviço?', 'Os dois termos descrevem a lavagem profunda do estofado. Detalhe manchas, odor e tecido para a proposta cobrir o necessário.'],
      ['O atendimento é no local?', 'Em geral sim, com equipamentos levados ao imóvel. Informe acesso, andar e elevador no pedido.']
    ]
  },
  'limpeza-de-estofados-e-tapetes': {
    name: 'Higienização de estofados e tapetes',
    local: 'Higienização de estofados e tapetes para poltronas, cadeiras, sofás, colchões e tapetes, com atendimento conforme a cobertura do CEP. Informe cidade e bairro para receber propostas da sua região.',
    types: ['Higienização de poltronas e cadeiras estofadas', 'Lavagem de tapetes e carpetes', 'Limpeza de colchões e cabeceiras', 'Higienização de sofás de tecido', 'Remoção de odor e pelos de animais'],
    example: 'Exemplo de pedido bem descrito: “4 cadeiras estofadas e um tapete de 2 m × 3 m, quero higienização no local.” Quantidade, medidas e material definem a proposta.',
    faq: [
      ['Como pedir higienização de estofados?', 'Liste as peças, quantidades, medidas e material, com cidade e CEP. Publique grátis e compare propostas.'],
      ['Tapete é lavado no local ou retirado?', 'Depende do profissional e do tamanho. Pergunte na proposta se inclui retirada e entrega.'],
      ['Posso juntar sofá, colchão e tapete?', 'Sim: liste todas as peças no mesmo pedido para orçar o conjunto.']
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
  // CTA com intenção de pedido, igual nas páginas alvo e hubs.
  html = html.replaceAll('Pedir orçamento grátis', 'Publicar pedido grátis');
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
  ['/servicos/limpeza-de-sofa/sao-bernardo-do-campo/', 'Limpeza de sofá em São Bernardo do Campo'],
  ['/servicos/diarista/', 'Diarista perto de você'],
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
