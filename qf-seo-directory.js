'use strict';

const searchForm = document.querySelector('.directory-search');
const searchInput = searchForm.elements.busca;
const catalog = document.querySelector('#catalogo');
const result = catalog.querySelector('[role="status"]');
const reset = catalog.querySelector('.directory-reset');
const cards = [...catalog.querySelectorAll('[data-service]')];
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

function filterCatalog(query, category, label) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  let count = 0;
  for (const card of cards) {
    card.hidden = (category && card.dataset.category !== category) ||
      !terms.every(term => normalize(card.dataset.service).includes(term));
    if (!card.hidden) count++;
  }
  catalog.open = true;
  reset.hidden = !terms.length && !category;
  result.hidden = reset.hidden;
  result.textContent = count ? label + ' · ' + count + (count === 1 ? ' serviço' : ' serviços') : 'Nenhum serviço encontrado.';
}

searchForm.addEventListener('submit', event => {
  event.preventDefault();
  filterCatalog(searchInput.value, '', searchInput.value.trim());
  catalog.scrollIntoView({ block: 'start' });
  catalog.querySelector('summary').focus({ preventScroll: true });
});

for (const link of document.querySelectorAll('[data-filter]')) {
  link.addEventListener('click', () => {
    searchInput.value = '';
    filterCatalog('', link.dataset.filter, link.textContent.trim());
  });
}

reset.addEventListener('click', () => {
  searchInput.value = '';
  filterCatalog('', '', '');
  catalog.querySelector('summary').focus();
});

document.querySelector('.directory-city select').addEventListener('change', event => {
  if (event.target.value) window.location.assign(event.target.value);
});

function openLinkedDetails() {
  if (!window.location.hash) return;
  const target = document.getElementById(window.location.hash.slice(1));
  const details = target?.closest('details');
  if (details) {
    details.open = true;
    target.scrollIntoView();
  }
}

window.addEventListener('hashchange', openLinkedDetails);
openLinkedDetails();

;(()=>{
 const main=document.querySelector('.seo-directory .seo-main'),header=document.querySelector('.seo-header-inner'),back=main?.querySelector('.directory-back');
 if(!main||!header||!back||!cards.length)return;
 const css=document.createElement('style');
 css.textContent=`
 body.seo-directory .seo-header-inner{min-height:64px;width:min(94%,1180px)}
 body.seo-directory .seo-header-inner img{width:145px;height:auto}
 body.seo-directory .seo-header .directory-back{display:flex;align-items:center;gap:6px;font-size:16px;font-weight:700;color:#061f4b;background:none;border:none;padding:0}
 .seo-directory .seo-header .directory-back svg{width:18px;height:18px}
 body.seo-directory .seo-main{width:min(94%,1180px);padding:24px 0;margin:auto}
 .qfc-box{border:1px solid #d5dfea;border-radius:17px;padding:24px 28px;box-shadow:0 6px 24px #031e4e17;margin:0 auto 24px;background:white}
 body.seo-directory .qfc-box h1{color:#061947;font-size:28px;margin:0 0 18px;font-weight:800}
 body.seo-directory .qfc-box .directory-search{display:flex;flex-direction:row;gap:0;align-items:stretch;border:1px solid #c4d1e1;border-radius:10px;width:100%;overflow:hidden}
 body.seo-directory .qfc-box .directory-search label{flex:1;min-width:0;border:none;padding:0 10px}
 body.seo-directory .qfc-box .directory-search input{min-width:0;width:100%;font-size:16px}
 body.seo-directory .qfc-box .directory-search button,body.seo-directory .qfc-post a{width:auto;min-height:44px;background:linear-gradient(110deg,#ec6100,#ff8100);border-radius:9px;color:white;font-size:15px;font-weight:700;text-decoration:none;display:flex;align-items:center;justify-content:center;padding:8px 20px;border:none}
 .qfc-groups{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:24px 0 14px}
 .qfc-groups details{border:0;border-left:1px solid #dce4ee;padding:0 22px;margin:0}
 .qfc-groups details:first-child{border:0;padding-left:0}
 .qfc-groups details:last-child{padding-right:0}
 .qfc-groups summary{list-style:none;font-size:21px;font-weight:800;cursor:pointer;color:#071e49;margin-bottom:10px}
 .qfc-groups summary::-webkit-details-marker{display:none}
 .qfc-groups i{display:grid;place-items:center;width:54px;height:54px;border-radius:14px;color:white;background:linear-gradient(140deg,#1487ff,#0047d2);margin-bottom:8px}
 .qfc-groups i svg{width:32px;height:32px}
 .qfc-groups details:nth-child(even) i{background:linear-gradient(135deg,#ff9800,#f86300)}
 body.seo-directory .qfc-groups a{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 0;min-height:43px;text-decoration:none;font-size:15px;color:#10244a;border-bottom:1px solid #e4eaf2}
 .qfc-groups a:after{content:'›';font-size:19px}
 body.seo-directory .qfc-groups a:hover{color:#005ac8}
 .qfc-all{display:block;padding:10px;border:none;background:none;color:#0059cf;font:inherit;font-weight:700;cursor:pointer;margin:auto}
 .qfc-box #catalogo:not([open]){display:none}
 .qfc-box #catalogo [hidden]{display:none!important}
 .qfc-post{display:flex;align-items:center;gap:24px;background:#e5f0ff;border-radius:16px;overflow:hidden;padding-right:24px}
 .qfc-post:before{content:'';width:24%;align-self:stretch;min-height:118px;background:linear-gradient(90deg,transparent 70%,#e5f0ff),url('/assets/qf-servicos-profissional.webp') 70% top/cover}
 .qfc-post div{flex:1;padding:14px 0}
 .qfc-post p,.qfc-post h2{margin:0;color:#071e49}
 .qfc-more{margin:15px 0 0}.qfc-more>summary{cursor:pointer;color:#104c95;font-weight:600;padding:8px 0}
 @media(max-width:800px){
 body.seo-directory .seo-header-inner img{width:115px}
 body.seo-directory .seo-header .directory-back{font-size:14px}
 body.seo-directory .seo-main{width:calc(100% - 28px);padding:14px 0}
 .qfc-box{padding:0;border:none;box-shadow:none;margin-bottom:12px}
 body.seo-directory .qfc-box h1{font-size:22px;margin-bottom:12px}
 body.seo-directory .qfc-box .directory-search button{padding-inline:12px;font-size:14px}
 .qfc-groups{display:block;margin:14px 0 4px}
 .qfc-groups details,.qfc-groups details:first-child{padding:0;border:1px solid #d5dfeb;border-radius:10px;margin:8px 0;overflow:hidden}
 .qfc-groups summary{display:flex;align-items:center;gap:12px;padding:7px 11px;font-size:16px;margin:0}
 .qfc-groups summary:after{content:'⌄';margin-left:auto}
 .qfc-groups details[open] summary{background:#eaf3ff}
 .qfc-groups details[open] summary:after{transform:rotate(180deg)}
 .qfc-groups i{width:34px;height:34px;margin:0;border-radius:8px}
 .qfc-groups i svg{width:21px;height:21px}
 body.seo-directory .qfc-groups a{margin:0 15px}
 .qfc-post{display:grid;grid-template-columns:29% 1fr;gap:12px;padding:0;background:transparent}
 .qfc-post:before{grid-row:2;width:100%;min-height:88px}
 .qfc-post div{grid-row:2;background:#e5f0ff;align-self:stretch;margin-left:-12px;padding:12px}
 .qfc-post a{grid-row:1;grid-column:1/-1}
 body.seo-directory .qfc-post h2{font-size:16px}.qfc-post p{font-size:13px}
 }`;
 document.head.append(css);
 const box=document.createElement('section'),post=document.createElement('section'),more=document.createElement('details');
 box.className='qfc-box';box.innerHTML='<h1>Categorias de serviços</h1><div class="qfc-groups"></div><button type="button" class="qfc-all">Ver todos os serviços →</button>';
 const groups=box.querySelector('.qfc-groups'),small=matchMedia('(max-width:800px)');
 const used=new Set();
 for(const [id,title,terms] of [['reformas','Reformas',['pedreiro','pintor','montador de moveis']],['instalacao','Instalações',['eletricista','encanador','ar condicionado']],['limpeza','Limpeza',['diarista','limpeza de estofados','pos obra']],['transporte','Transportes',['frete','mudanca','carreto']]]){
 const d=document.createElement('details'),s=document.createElement('summary'),i=document.createElement('i');
 const svg=main.querySelector('[data-filter="'+id+'"] svg');if(svg)i.append(svg.cloneNode(true));
 s.append(i,title);d.append(s);
 const add=c=>{if(!c||used.has(c))return;used.add(c);const a=document.createElement('a');a.href=c.href;a.textContent=c.querySelector('b').textContent;d.append(a)};
 for(const term of terms)add(cards.find(c=>!used.has(c)&&normalize(c.dataset.service).replace(/-/g,' ').includes(term)));
 for(const c of cards){if(d.children.length>=4)break;if(c.dataset.category===id&&!/eletricista|encanador/.test(c.href))add(c)}
 d.open=!small.matches||id==='reformas';groups.append(d);
 }
 small.addEventListener('change',()=>[...groups.children].forEach((d,n)=>d.open=!small.matches||!n));
 post.className='qfc-post';post.innerHTML='<div><h2>Não encontrou o serviço?</h2><p>Descreva o que precisa e receba propostas.</p></div><a href="/?pedido=1#/auth/cliente/cadastro">Publicar pedido grátis</a>';
 more.className='qfc-more';more.innerHTML='<summary>Serviços por cidade e guias</summary>';
 header.querySelector('.seo-menu')?.remove();header.append(back);
 groups.before(searchForm);searchForm.querySelector('button').textContent='Buscar';
 box.append(catalog);
 for(const el of [...main.children]){
 if(el.matches('nav,.directory-toolbar,.directory-hero,.directory-cta'))el.remove();
 else more.append(el);
 }
 main.append(box,post,more);
 for(const chip of more.querySelectorAll('[data-filter]'))chip.addEventListener('click',()=>{groups.style.display='none';all.style.display='none';more.open=false;catalog.scrollIntoView()});
 const all=box.querySelector('.qfc-all');
 all.onclick=()=>{searchInput.value='';filterCatalog('','','');catalog.querySelector('summary').focus({preventScroll:true})};
 searchForm.addEventListener('submit',()=>{groups.hidden=true;groups.style.display='none';all.hidden=true;all.style.display='none';box.scrollIntoView({block:'start'})});
 const restore=()=>{groups.hidden=false;groups.style.display='';all.hidden=false;all.style.display=''};
 reset.addEventListener('click',restore);catalog.addEventListener('toggle',()=>{if(!catalog.open)restore()});
 if(location.hash&&more.querySelector('[id="'+CSS.escape(location.hash.slice(1))+'"]'))more.open=true;
 openLinkedDetails();
})();
;(()=>{const script=document.createElement('script');script.src='/qf-rodape-1812.js';document.head.append(script)})();
