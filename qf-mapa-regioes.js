/* QuemFaz V12.3.0 — "Onde estão os profissionais cadastrados": mapa das regiões na home do computador.
   Usa os mesmos números do contador (qf_home_stats: só totais por cidade, sem dado pessoal).
   Sem resposta do banco e sem cache, o cartão não aparece: nunca mostra número inventado.
   Também expõe QFCidadesNorm, que junta nomes digitados diferente (ex.: "sao paulo", "Saopaulo")
   para o contador "Ver cidades" e o mapa contarem a mesma cidade uma vez só. */
(function (g) {
  'use strict';

  // chave -> [nome, latitude, longitude, região]
  var CIDADES = {
    'sao paulo': ['São Paulo', -23.55, -46.63, 'capital'],
    'guarulhos': ['Guarulhos', -23.46, -46.53, 'norte'],
    'sao bernardo do campo': ['São Bernardo do Campo', -23.69, -46.56, 'abc'],
    'praia grande': ['Praia Grande', -24.01, -46.41, 'baixada'],
    'santo andre': ['Santo André', -23.66, -46.53, 'abc'],
    'diadema': ['Diadema', -23.69, -46.62, 'abc'],
    'mogi das cruzes': ['Mogi das Cruzes', -23.52, -46.19, 'leste'],
    'osasco': ['Osasco', -23.53, -46.79, 'oeste'],
    'maua': ['Mauá', -23.67, -46.46, 'abc'],
    'sao vicente': ['São Vicente', -23.96, -46.39, 'baixada'],
    'carapicuiba': ['Carapicuíba', -23.52, -46.84, 'oeste'],
    'jundiai': ['Jundiaí', -23.19, -46.88, ''],
    'ribeirao pires': ['Ribeirão Pires', -23.71, -46.41, 'abc'],
    'suzano': ['Suzano', -23.54, -46.31, 'leste'],
    'taboao da serra': ['Taboão da Serra', -23.61, -46.79, 'oeste'],
    'itaquaquecetuba': ['Itaquaquecetuba', -23.49, -46.35, 'leste'],
    'mongagua': ['Mongaguá', -24.09, -46.62, 'baixada'],
    'embu das artes': ['Embu das Artes', -23.65, -46.85, 'oeste'],
    'santana de parnaiba': ['Santana de Parnaíba', -23.44, -46.92, 'oeste'],
    'santos': ['Santos', -23.96, -46.33, 'baixada'],
    'sao caetano do sul': ['São Caetano do Sul', -23.62, -46.55, 'abc'],
    'barueri': ['Barueri', -23.51, -46.88, 'oeste'],
    'franco da rocha': ['Franco da Rocha', -23.32, -46.73, 'norte'],
    'itanhaem': ['Itanhaém', -24.18, -46.79, 'baixada'],
    'itapecerica da serra': ['Itapecerica da Serra', -23.72, -46.85, 'oeste'],
    'itapevi': ['Itapevi', -23.55, -46.93, 'oeste'],
    'jandira': ['Jandira', -23.53, -46.90, 'oeste'],
    'sao jose dos campos': ['São José dos Campos', -23.22, -45.89, ''],
    'cotia': ['Cotia', -23.60, -46.92, 'oeste'],
    'cajamar': ['Cajamar', -23.35, -46.88, 'norte'],
    'caieiras': ['Caieiras', -23.36, -46.74, 'norte'],
    'cubatao': ['Cubatão', -23.89, -46.42, 'baixada'],
    'guaruja': ['Guarujá', -23.99, -46.26, 'baixada'],
    'ferraz de vasconcelos': ['Ferraz de Vasconcelos', -23.54, -46.37, 'leste'],
    'campo limpo paulista': ['Campo Limpo Paulista', -23.21, -46.79, ''],
    'itu': ['Itu', -23.26, -47.30, ''],
    'salto': ['Salto', -23.20, -47.29, ''],
    'jacarei': ['Jacareí', -23.30, -45.97, ''],
    'embu guacu': ['Embu-Guaçu', -23.83, -46.81, 'oeste'],
    'rio grande da serra': ['Rio Grande da Serra', -23.74, -46.40, 'abc'],
    'mairinque': ['Mairinque', -23.54, -47.18, ''],
    'vargem grande paulista': ['Vargem Grande Paulista', -23.60, -47.02, 'oeste'],
    'peruibe': ['Peruíbe', null, null, 'baixada']
  };
  // Nomes digitados diferente que são a mesma cidade.
  var ALIAS = {
    'saopaulo': 'sao paulo', 'sao pauloq': 'sao paulo', 'sao paulo sp': 'sao paulo',
    'diadema sp': 'diadema', 'diadema jabaquara sao paulo abcd': 'diadema',
    'sao caetano': 'sao caetano do sul', 'sao bernardo': 'sao bernardo do campo',
    'alphaville': 'barueri'
  };
  var REGIOES = [
    ['capital', 'São Paulo (capital)'],
    ['abc', 'Grande ABC'],
    ['oeste', 'Osasco e região oeste'],
    ['baixada', 'Baixada Santista'],
    ['leste', 'Alto Tietê (Mogi, Suzano)'],
    ['norte', 'Guarulhos e norte']
  ];
  // Janela do mapa (graus) e tamanho do desenho.
  var LAT_N = -23.10, LAT_S = -24.25, LON_O = -47.35, LON_L = -45.85, W = 520, H = 436;

  function chave(s) {
    var k = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    return ALIAS[k] || k;
  }
  function bonito(s) {
    return String(s || '').toLowerCase().replace(/(^|[\s\-'])([a-zà-ÿ])/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/ (De|Do|Da|Dos|Das|E) /g, function (m) { return m.toLowerCase(); });
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  // Junta variações do mesmo nome. Número só vale a partir de 3 profissionais (regra do contador).
  function norm(lista) {
    var mapa = {}, ordem = [];
    (Array.isArray(lista) ? lista : []).forEach(function (c) {
      var k = chave(c && c.cidade); if (!k) return;
      var uf = c.uf || '', n = Number(c.n); n = isFinite(n) && n > 0 ? n : 0;
      if (!mapa[k]) { mapa[k] = { key: k, cidade: CIDADES[k] ? CIDADES[k][0] : bonito(c.cidade), uf: uf, n: 0 }; ordem.push(k); }
      mapa[k].n += n;
      if (!mapa[k].uf && uf) mapa[k].uf = uf;
    });
    return ordem.map(function (k) { var r = mapa[k]; return { key: r.key, cidade: r.cidade, uf: r.uf, n: r.n >= 3 ? r.n : null }; })
      .sort(function (a, b) { return (b.n || 0) - (a.n || 0); });
  }
  g.QFCidadesNorm = norm;

  function proj(lat, lon) { return [(lon - LON_O) / (LON_L - LON_O) * W, (LAT_N - lat) / (LAT_N - LAT_S) * H]; }
  function dentro(lat, lon) { return lat <= LAT_N && lat >= LAT_S && lon >= LON_O && lon <= LON_L; }
  function f1(x) { return (Math.round(x * 10) / 10).toFixed(1); }

  var OCEANO = [[-24.25, -46.90], [-24.19, -46.80], [-24.10, -46.62], [-24.03, -46.42], [-23.99, -46.30], [-23.93, -46.20], [-23.85, -46.14], [-23.82, -46.00], [-23.78, -45.85]];

  var alturaMapa = H; // altura do desenho (unidades do viewBox); cresce para igualar a coluna da direita
  function mapaSvg(lista, h) {
    h = Math.max(H, Math.min(H + 300, Number(h) || H));
    // costa: segue a linha original e, se o desenho ficou mais alto, continua para o sudoeste
    var pts = OCEANO.map(function (p) { var q = proj(p[0], p[1]); return [q[0], q[1]]; });
    var ini = pts[0], base = [];
    if (h > H) {
      var k = (pts[1][0] - pts[0][0]) / (pts[1][1] - pts[0][1]); // inclinação do primeiro trecho da costa (x por y; negativa)
      var xs = ini[0] + k * (h - ini[1]);
      if (xs < 0) { var ys = ini[1] + (0 - ini[0]) / k; pts.unshift([0, ys]); base = [[0, h]]; }
      else { pts.unshift([xs, h]); }
    }
    var costa = pts.map(function (q) { return f1(q[0]) + ',' + f1(q[1]); }).join(' L');
    var oceano = 'M' + costa + ' L' + W + ',' + h + (base.length ? ' L0,' + h : '') + ' Z';
    var grade = '';
    for (var gy = 87; gy < h; gy += 87) grade += 'M0 ' + gy + 'H' + W;
    for (var gx = 104; gx < W; gx += 104) grade += 'M' + gx + ' 0V' + h;
    var grandes = '', pequenos = '', sp = null;
    lista.forEach(function (c) {
      var d = CIDADES[c.key]; if (!d || d[1] == null || !dentro(d[1], d[2])) return;
      var p = proj(d[1], d[2]), tip = '<title>' + esc(d[0]) + (c.n ? ': ' + c.n + ' profissionais' : '') + '</title>';
      if (c.n) {
        var r = Math.min(34, 2.4 * Math.sqrt(c.n));
        grandes += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="' + f1(r) + '"' + (c.key === 'sao paulo' ? ' fill-opacity="0.78"' : '') + '>' + tip + '</circle>';
        if (c.key === 'sao paulo') sp = { x: p[0], y: p[1], n: c.n };
      } else {
        pequenos += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="3.2">' + tip + '</circle>';
      }
    });
    var txt = '<g class="qf-mapa__rotulos">' +
      (sp ? '<text x="' + f1(sp.x) + '" y="' + f1(sp.y - 2.6) + '" text-anchor="middle" class="qf-mapa__sp">São Paulo</text><text x="' + f1(sp.x) + '" y="' + f1(sp.y + 13.4) + '" text-anchor="middle" class="qf-mapa__sp qf-mapa__sp--n">' + sp.n + '</text>' : '') +
      '<text x="296" y="128">Guarulhos</text><text x="186" y="146" text-anchor="end">Osasco e região</text>' +
      '<text x="402" y="146" text-anchor="middle">Mogi das Cruzes</text><text x="172" y="30">Jundiaí</text>' +
      '<text x="498" y="34" text-anchor="end">São José dos Campos</text><text x="288" y="256" text-anchor="middle">Grande ABC</text>' +
      '<text x="300" y="396" text-anchor="middle">Baixada Santista</text></g>';
    var eY = h - 20;
    return '<svg viewBox="0 0 ' + W + ' ' + f1(h) + '" width="100%" role="img" aria-label="Mapa estilizado da Grande São Paulo e da Baixada Santista com a quantidade de profissionais por cidade">' +
      '<rect width="' + W + '" height="' + f1(h) + '" class="qf-mapa__terra"/>' +
      '<path class="qf-mapa__grade" d="' + grade + '"/>' +
      '<path class="qf-mapa__mar" d="' + oceano + '"/><path class="qf-mapa__costa" d="M' + costa + '"/>' +
      '<text x="440" y="372" text-anchor="middle" class="qf-mapa__oceano">Oceano Atlântico</text>' +
      '<g class="qf-mapa__poucos">' + pequenos + '</g><g class="qf-mapa__muitos">' + grandes + '</g>' + txt +
      '<path class="qf-mapa__escala" d="M18 ' + f1(eY) + 'H52M18 ' + f1(eY - 5) + 'V' + f1(eY + 5) + 'M52 ' + f1(eY - 5) + 'V' + f1(eY + 5) + '"/><text x="35" y="' + f1(eY - 10) + '" text-anchor="middle" class="qf-mapa__escala-t">10 km</text></svg>';
  }

  function cartaoHtml(d) {
    var total = Number(d && d.total) || 0, lista = norm(d && d.lista);
    if (total < 1 || !lista.length) return '';
    var porRegiao = {}, soma = 0;
    lista.forEach(function (c) { var r = CIDADES[c.key] && CIDADES[c.key][3]; if (r && c.n) { porRegiao[r] = (porRegiao[r] || 0) + c.n; soma += c.n; } });
    var maioria = soma / total >= 0.5;
    var fora = lista.filter(function (c) { var x = CIDADES[c.key]; return c.n && !(x && x[1] != null && dentro(x[1], x[2])); }).slice(0, 3).map(function (c) { return c.cidade; });
    var ufs = []; lista.forEach(function (c) { if (c.uf && c.uf !== 'SP' && ufs.indexOf(c.uf) < 0) ufs.push(c.uf); });
    var tiles = REGIOES.filter(function (r) { return porRegiao[r[0]]; }).sort(function (a, b) { return porRegiao[b[0]] - porRegiao[a[0]]; }).map(function (r) {
      return '<div class="qf-mapa__tile"><b>' + porRegiao[r[0]] + '</b><span>' + esc(r[1]) + '</span></div>';
    }).join('');
    var alem = '';
    if (fora.length || ufs.length) {
      alem = 'Também temos profissionais ' + (fora.length ? 'em ' + esc(fora.join(', ')) + (ufs.length ? ' e ' : '') : '') + (ufs.length ? 'em outros estados (' + esc(ufs.join(', ')) + ')' : '') + '. ';
    }
    return '<section class="qf-mapa" data-qf-mapa aria-labelledby="qf-mapa-t">' +
      '<div class="qf-mapa__head"><div class="qf-mapa__icone" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg></div>' +
      '<div><h2 id="qf-mapa-t">Onde estão os profissionais cadastrados</h2><p><strong>' + total + ' profissionais</strong> em ' + lista.length + ' cidades' + (maioria ? ', a maioria na Grande São Paulo e na Baixada Santista.' : '.') + '</p></div></div>' +
      '<div class="qf-mapa__mapa">' + mapaSvg(lista, alturaMapa) + '</div>' +
      '<div class="qf-mapa__legenda"><span><i class="qf-mapa__bola"></i>círculo maior = mais profissionais</span><span><i class="qf-mapa__bola qf-mapa__bola--vazia"></i>1 ou 2 profissionais</span></div>' +
      (tiles ? '<div class="qf-mapa__tiles">' + tiles + '</div>' : '') +
      '<p class="qf-mapa__rodape">' + alem + '<strong>Não vê a sua cidade? Publique o pedido mesmo assim.</strong></p></section>';
  }

  // ---- dados e montagem ----
  var dados = null, timer = null, tentativas = 0, agendado = false;
  function lerCache() { try { var s = JSON.parse(g.localStorage.getItem('qf_home_stats') || 'null'); if (s && s.total) dados = s; } catch (_) {} }
  function pintar() {
    document.querySelectorAll('[data-qf-mapa]').forEach(function (el) {
      var h = dados ? cartaoHtml(dados) : '';
      if (!h) { el.remove(); return; }
      var t = document.createElement('div'); t.innerHTML = h; el.replaceWith(t.firstChild);
    });
    agendarAjuste();
  }
  function buscar() {
    var c = g.QFCloud && g.QFCloud.client;
    if (!c) { if (tentativas++ < 12) setTimeout(buscar, 1500); return; }
    Promise.resolve(c.rpc('qf_home_stats')).then(function (r) {
      if (!r || r.error || !r.data || !r.data.total) return;
      dados = r.data; try { g.localStorage.setItem('qf_home_stats', JSON.stringify(r.data)); } catch (_) {}
      pintar(); montar();
    }).catch(function () {});
  }
  // Os cartões compartilham uma linha: mesmo início e mesma altura.
  function subirComo() {
    var serv = document.querySelector('#qf-sec-servicos'), como = document.querySelector('#qf-sec-como');
    var visual = document.querySelector('.qf-home-visual');
    if (!serv || !como || !visual || !visual.parentNode) return;
    var row = document.querySelector('.qf-home-guide-row');
    if (!row) { row = document.createElement('div'); row.className = 'qf-home-guide-row'; visual.parentNode.appendChild(row); }
    if (serv.parentNode !== row) row.appendChild(serv);
    como.classList.add('qf-como-direita');
    if (como.parentNode !== row) row.appendChild(como);
  }
  // O mapa ocupa uma faixa própria; a altura não estica a coluna da esquerda.
  function agendarAjuste() {}

  function montar() {
    agendado = false;
    if (!g.matchMedia || !g.matchMedia('(min-width:900px)').matches) return;
    subirComo();
    var visual = document.querySelector('.qf-home-visual');
    if (!visual || !visual.parentNode || document.querySelector('[data-qf-mapa]')) return;
    if (!dados) lerCache();
    var h = dados ? cartaoHtml(dados) : '';
    if (h) { var t = document.createElement('div'); t.innerHTML = h; visual.parentNode.appendChild(t.firstChild); agendarAjuste(); }
    if (!timer) {
      buscar();
      timer = setInterval(function () { if (!document.querySelector('[data-qf-mapa]')) { clearInterval(timer); timer = null; return; } if (!document.hidden) { tentativas = 0; buscar(); } }, 60000);
    }
  }
  function agendar() { if (agendado) return; agendado = true; (g.requestAnimationFrame || setTimeout)(montar); }
  function iniciar() {
    new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true });
    agendar();
    if (g.matchMedia) { try { g.matchMedia('(min-width:900px)').addEventListener('change', agendar); } catch (_) {} }
  }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
  g.QFMapaRegioes = { norm: norm, html: cartaoHtml };
})(window);

// Apresentação da home pública. O pedido continua no fluxo nativo.
;(()=>{
 const paths={
 search:'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
 pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13 M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 home:'M2 11 12 3l10 8 M5 10v11h5v-6h4v6h5V10',
 plug:'M8 2v6m8-6v6M5 8h14v3a7 7 0 0 1-14 0zM12 18v4',
 clean:'M9 3h6l1 6-3 4v8H3v-6l4-5V6h4M18 11v6m-3-3h6M19 3v4m-2-2h4',
 paint:'M3 3h15v7H3zM18 6h3v7l-10 2v3m-1 0h2v4h-2z',
 tool:'M21 4l-5 5-2-1-1-2 5-5a7 7 0 0 0-9 9l-7 7a3 3 0 0 0 5 5l7-7a7 7 0 0 0 7-11z',
 check:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6zM8 12l3 3 5-6',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 clock:'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 doc:'M6 3h9l4 4v14H5V3zM9 11h6M9 15h5',
 people:'M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2a8 7 0 0 1 16 0v2M18 4q6 4 0 7m1 3 3 5',
 plus:'M12 6v12M6 12h12M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0'};
 const icon=k=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>';
 const categories=[['home','Reformas','Construção, alvenaria e reparos','Pedreiro'],['plug','Instalações','Elétrica e hidráulica','Eletricista'],['clean','Limpeza','Residencial e comercial','Diarista'],['paint','Pintura','Paredes e fachadas','Pintor'],['tool','Mais serviços','Veja as categorias','']];
 const benefits=[['check','Profissionais verificados','Selo de verificação'],['star','Avaliações reais','Notas de clientes'],['clock','Resposta rápida','Avisos de pedidos'],['plus','Grátis para você','Sem compromisso']];
 function mount(){
 const root=document.querySelector('.qf-m3l');
 if(!root||root.querySelector('.nova-vitrine'))return;
 const hero=root.querySelector('.qf-m3l-hero'),menu=root.querySelector('.qf-m3l-menu'),brand=root.querySelector('.qf-m3l-brand');
 if(!hero||!menu||!brand)return;
 const panel=document.createElement('div');panel.className='nova-vitrine';
 panel.innerHTML=`<section class="nv-hero"><div class="nv-wrap nv-columns"><div class="nv-copy">
 <span class="nv-label">${icon('check')} Profissionais da sua região</span>
 <h1>Encontre quem faz<br>o serviço que você <em>precisa.</em></h1>
 <p>Reformas, instalações, limpeza, pintura e muito mais. Publique seu pedido grátis e receba propostas de profissionais da sua região.</p>
 <form class="nv-search">
 <label>${icon('search')}<span>O que você precisa?<input type="search" required maxlength="100" list="nv-list" placeholder="Ex.: pintura, elétrica"></span></label>
 <label>${icon('pin')}<span>Seu bairro ou cidade<input type="text" maxlength="80" placeholder="Ex.: Santo André, SP"></span></label>
 <button class="nv-orange">${icon('search')} Buscar profissionais</button></form><datalist id="nv-list"></datalist>
 <div class="nv-pop">Popular: ${['Pintura','Limpeza','Reforma','Eletricista','Encanador','Montagem de móveis'].map(s=>'<button type="button" data-nv-service="'+s+'">'+s+'</button>').join('')}</div>
 <div class="nv-benefits">${benefits.map(([i,t,s])=>'<div>'+icon(i)+'<span><b>'+t+'</b>'+s+'</span></div>').join('')}</div></div>
 <div class="nv-art"><div class="nv-image" role="img" aria-label="Equipe de pintura, manutenção e limpeza"></div>
 <div class="nv-note">${icon('check')}<span><b>Pedido gratuito</b>Publique sem compromisso</span></div>
 <div class="nv-note">${icon('star')}<span><b>Avaliações</b>Compare os profissionais</span></div>
 <div class="nv-note">${icon('pin')}<span><b>Na sua região</b>Até 4 contatos</span></div></div></div></section>
 <section class="nv-wrap nv-services" id="nv-servicos"><div class="nv-line"><h2>O que você precisa hoje?</h2><a href="/servicos/">Ver todas as categorias →</a></div><p>Escolha uma categoria e encontre profissionais especializados.</p>
 <div class="nv-grid">${categories.map(([i,t,s,q])=>'<a href="'+(q?'/servicos/'+q.toLowerCase()+'/':'/servicos/')+'"><i>'+icon(i)+'</i><span><b>'+t+'</b>'+s+'<strong>Ver serviços →</strong></span></a>').join('')}</div></section>
 <section class="nv-wrap nv-how" id="nv-como"><small>SIMPLES E RÁPIDO</small><h2>Publique seu pedido em 3 passos</h2><div>${[['doc','Descreva o serviço','Conte o que precisa e informe o local.'],['people','Receba propostas','Até 4 profissionais podem entrar em contato.'],['check','Escolha e contrate','Compare as propostas e escolha a melhor.']].map(([i,t,s],n)=>'<article><sup>'+(n+1)+'</sup>'+icon(i)+'<span><b>'+t+'</b>'+s+'</span></article>').join('')}</div>
 <button class="nv-orange" data-nv-order>Publicar meu pedido grátis →</button></section>`;
 const inputs=panel.querySelectorAll('input'),service=inputs[0],place=inputs[1];
 function openOrder(query,city){
 const slot=root.querySelector('#qf-pedido-facil');
 if(!slot){hero.scrollIntoView();return}
 if(!slot.closest('dialog')&&(slot.hidden||slot.querySelector('#home-service-search')))root.querySelector('.qf-m3l-cta-band [data-action="landing-all-services"]')?.click();
 const input=root.querySelector('#home-service-search'),problem=root.querySelector('#home-problem');
 if(!input){(root.querySelector('#qf-pedido-facil')||hero).scrollIntoView({block:'start'});return}
 if(!input.closest('dialog'))root.classList.add('nv-open');
 if(query){
 input.value=query;input.dispatchEvent(new Event('input',{bubbles:true}));
 const options=Array.from(root.querySelectorAll('#home-service-results [role=option]'));
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const match=options.find(b=>norm(b.textContent)===norm(query));if(match)match.click();
 if(city&&problem&&!problem.value.trim()){problem.value=query+' em '+city+' — ';problem.dispatchEvent(new Event('input',{bubbles:true}))}
 }
 input.scrollIntoView({block:'center'});input.focus({preventScroll:true});
 }
 panel.querySelector('form').onsubmit=e=>{e.preventDefault();openOrder(service.value.trim(),place.value.trim())};
 service.onfocus=()=>{const list=panel.querySelector('datalist');if(list.childElementCount)return;root.querySelectorAll('#home-service option').forEach(opt=>{if(opt.value)list.append(new Option(opt.textContent,opt.textContent))})};
 root.addEventListener('click',e=>{
 const b=e.target.closest('[data-nv-service],[data-nv-order],[data-nv-how],[data-nv-about]');
 if(!b)return;
 e.preventDefault();
 if(b.hasAttribute('data-nv-how')){if(about.open)about.close();b.closest('.qf-m3l-mobile-menu')?.removeAttribute('open');how.focus({preventScroll:true});return how.scrollIntoView({block:'center'})}
 if(b.hasAttribute('data-nv-about')){b.closest('.qf-m3l-mobile-menu')?.removeAttribute('open');return about.showModal()}
 if(b.dataset.nvService){service.value=b.dataset.nvService;service.focus();return}
 openOrder(service.value.trim(),place.value.trim())
 });
 const logo=brand.querySelector('img');
 if(logo){logo.src='/assets/qf-logo-20261013.webp';logo.width=150;logo.height=50}
 const how=panel.querySelector('.nv-how');
 how.tabIndex=-1;
 const drawings=[
 '<rect x="17" y="10" width="31" height="41" rx="5" fill="white" stroke="#0a58bd"/><rect x="25" y="6" width="15" height="8" rx="3" fill="#146dda"/><path d="M24 23h16m-16 7h10m-10 7h6" stroke="#146dda"/><path d="M33 45l2-8 17-17 6 6-17 17z" fill="#ff931e" stroke="#a74600"/><path d="M49 23l6 6" stroke="white"/>',
 '<path d="M8 12h32q4 0 4 4v15q0 4-4 4H23L12 43v-8H8q-4 0-4-4V16q0-4 4-4Z" fill="white" stroke="#145dc0"/><path d="M12 20h23M12 26h13" stroke="#146dda"/><path d="M31 27h24q4 0 4 4v12q0 4-4 4h-3v7l-10-7H31q-4 0-4-4V31q0-4 4-4Z" fill="#ff8215" stroke="#db6200"/><path d="M35 37h.5m7 0h.5m7 0h.5" stroke="white" stroke-width="4"/>',
 '<path d="M32 5L11 14v14q0 19 21 29 21-10 21-29V14Z" fill="#fff" stroke="#0956bd"/><path d="M32 11L17 18v10q0 14 15 22 15-8 15-22V18Z" fill="#0867d9"/><path d="M23 29l6 6 12-13" stroke="#fff" stroke-width="4"/><path d="M51 34l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#ff8a0a" stroke="white"/>'
 ];
 how.querySelectorAll('article').forEach((step,n)=>{
 step.querySelector('svg').outerHTML='<svg class="nv-drawing" aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="31" fill="'+(n===1?'#fff1df':'#e6f2ff')+'"/>'+drawings[n]+'</svg>';
 });
 const about=document.createElement('dialog');
 about.className='nv-about';about.setAttribute('aria-labelledby','nv-about-title');
 about.innerHTML=`<button type="button" class="nv-dismiss" aria-label="Fechar Sobre" autofocus>×</button>
 <img src="/assets/qf-logo-20261013.webp" width="135" height="45" alt="Quem Faz Serviços">
 <h2 id="nv-about-title">Sobre o Quem Faz Serviços</h2>
 <p>O Quem Faz conecta quem precisa de um serviço a profissionais da região. Você pode pedir orçamentos para reparos, reformas, instalações, limpeza e outros serviços.</p>
 <section>${icon('doc')}<div><strong>Para quem quer contratar</strong><p>Publicar um pedido é grátis. Até quatro profissionais podem entrar em contato. Compare preços, prazos e avaliações antes de escolher. Você só contrata se quiser.</p></div></section>
 <section>${icon('tool')}<div><strong>Para quem oferece serviços</strong><p>Cadastre suas especialidades e a região onde atende para encontrar pedidos compatíveis. Consulte os planos e créditos na área profissional.</p></div></section>
 <div class="nv-links"><button type="button" class="nv-orange" data-nv-how>Como funciona</button><a href="/para-profissionais/">Sou profissional →</a></div>`;
 about.querySelector('.nv-dismiss').onclick=()=>about.close();
 panel.append(about);
 const style=document.createElement('style');
 style.textContent=`
 #app-shell .nv-home .qf-m3l-brand img{width:148px;height:auto;display:block}
 #app-shell .nv-home .nv-how article{background:white;border:1px solid #dae8fa;border-radius:12px;padding:12px 14px;position:relative;font-size:13px;line-height:1.4;gap:12px}
 #app-shell .nv-home .nv-how>div{gap:14px;margin:14px 0}
 #app-shell .nv-home .nv-how sup{position:absolute;left:6px;top:6px;background:#074fab;color:white;font-size:11px;line-height:20px;text-align:center;padding:0;width:20px;height:20px}
 #app-shell .nv-home .nv-how .nv-drawing{width:60px;height:60px;flex:none}
 #app-shell .nv-home .nv-how b{font-size:15px}
 #app-shell .nv-home .nv-about{position:fixed;inset:0;margin:auto;background:#fff;color:#102852;padding:24px;border:0;border-radius:18px;width:min(530px,94vw);max-height:88dvh;overflow:auto;box-shadow:0 20px 80px #00173344;text-align:left}
 .nv-about::backdrop{background:#00173999}
 .nv-about .nv-dismiss{position:absolute;right:12px;top:12px;border:0;background:#edf4ff;color:#123b80;border-radius:50%;font-size:24px;width:40px;height:40px;cursor:pointer}
 #app-shell .nv-about h2{margin:12px 0 8px}
 #app-shell .nv-about p{font-size:15px;line-height:1.5;color:#283e5c;margin:5px 0 14px}
 .nv-about section{display:flex;gap:12px;padding-top:14px;border-top:1px solid #dae5f2}
 .nv-about section svg{color:#065bc3;flex:none}
 .nv-about section+section svg{color:#dc6100}
 .nv-about .nv-links{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
 .nv-about .nv-links a{font-size:14px;color:#074fa8;font-weight:700}
 @media(max-width:990px){#app-shell .nv-home .nv-how>div{grid-template-columns:1fr;gap:8px}#app-shell .nv-home .nv-how article{padding:10px 12px}#app-shell .nv-home .nv-how .nv-drawing{width:50px;height:50px}#app-shell .nv-home .nv-about{padding:18px}#app-shell .nv-home .qf-m3l-brand img{width:127px}}
 `;
 panel.append(style);
 menu.innerHTML='<a href="/">Início</a><a href="/servicos/">Categorias ⌄</a><button data-nv-how>Como funciona</button><a href="/para-profissionais/">Profissionais</a><button data-nv-about>Sobre</button><button data-action="landing-my-orders">Meus pedidos</button><button class="nv-orange" data-nv-order>'+icon('plus')+' Publicar pedido grátis</button>';
 const mobileHow=root.querySelector('.qf-m3l-mobile-menu [data-desk-go]');
 if(mobileHow){mobileHow.removeAttribute('data-desk-go');mobileHow.setAttribute('data-nv-how','');mobileHow.insertAdjacentHTML('afterend','<button type="button" data-nv-about>Sobre</button>')}
 if(!location.search&&(!location.hash||location.hash==='#/'))root.classList.add('nv-start');
 hero.before(panel);root.classList.add('nv-home');
 const info=new URLSearchParams(location.search).get('info');
 if(info==='sobre')about.showModal();
 if(info==='como')requestAnimationFrame(()=>how.scrollIntoView({block:'center'}));
 }
 function run(){mount();new MutationObserver(mount).observe(document.body,{childList:true,subtree:true})}
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';sheet.href='/qf-vitrine-1812.css';const fix=document.createElement('link');fix.rel='stylesheet';fix.href='/qf-alinhamento-1812.css';document.head.appendChild(fix);
 sheet.onload=()=>{if(document.body)run();else document.addEventListener('DOMContentLoaded',run,{once:true})};
 document.head.appendChild(sheet);
})();

;(()=>{const script=document.createElement('script');script.src='/qf-rodape-1812.js';document.head.append(script)})();
