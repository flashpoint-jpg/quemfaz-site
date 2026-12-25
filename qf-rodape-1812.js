(()=>{
 const style=document.createElement('style');
 style.textContent=`
 body.seo-directory footer.seo-footer.qfc-foot,#app-shell .nv-home footer.qfc-foot{background:#032452;color:#fff;padding:26px 0 16px;text-align:left;font:14px/1.45 Arial,sans-serif}
 .qfc-foot *{box-sizing:border-box}
 .qfc-foot .qfc-inner{width:min(94%,1320px);margin:auto}
 .qfc-foot .qfc-cols{display:grid;grid-template-columns:1.35fr repeat(4,1fr);gap:4%;align-items:start}
 .qfc-foot .qfc-logo{width:154px;height:auto;display:block;margin:-5px 0 6px}
 .qfc-foot .qfc-brand p{color:#ebf3ff;font-size:14px;max-width:240px;line-height:1.45;margin:5px 0 10px}
 .qfc-foot .qfc-net{display:flex;align-items:center;gap:12px}
 .qfc-foot .qfc-net a{display:flex;align-items:center;justify-content:center;background:none;border:0;padding:0;width:30px;height:30px}
 .qfc-foot .qfc-net svg{width:23px;height:23px}
 .qfc-foot .qfc-net .qf-social__name{display:none}
 .qfc-foot .qfc-cols details{padding:0;background:none;border:none;margin:0}
 .qfc-foot .qfc-cols summary{list-style:none;cursor:pointer;font-size:17px;color:white;font-weight:750;margin:0 0 10px;padding:0}
 .qfc-foot summary::-webkit-details-marker{display:none}
 .qfc-foot .qfc-cols details :is(a,button),.qfc-foot .qfc-legal a{color:#fff;display:block;background:none;border:0;padding:4px 0;margin:0;font:inherit!important;text-decoration:none;text-align:left;cursor:pointer}
 .qfc-foot :is(a,button):hover{text-decoration:underline!important}
 @media(min-width:741px){.qfc-foot .qfc-cols summary{cursor:default}}\n .qfc-foot .qfc-legal{display:flex;align-items:center;gap:20px;border-top:1px solid #ffffff50;margin-top:17px;padding-top:12px;font-size:13px}
 .qfc-legal span{margin-right:auto}
 @media(max-width:740px){
 .qfc-foot .qfc-inner{width:calc(100% - 32px)}
 .qfc-foot .qfc-cols{display:block}
 .qfc-foot .qfc-brand{display:flex;align-items:center;justify-content:space-between;padding-bottom:12px}
 .qfc-foot .qfc-brand p{display:none}
 .qfc-foot .qfc-logo{width:132px;margin:0}
 .qfc-foot .qfc-cols details{border-top:1px solid #ffffff55}
 .qfc-foot .qfc-cols summary{padding:12px 0;margin:0;font-size:15px}
 .qfc-foot summary:after{content:'+';float:right}
 .qfc-foot details[open] summary:after{content:'−'}
 .qfc-foot .qfc-cols details :is(a,button){padding:10px 0}
 .qfc-foot .qfc-legal{margin-top:0;gap:6px 12px;flex-wrap:wrap;font-size:12px}
 #app-shell .nv-home footer.qfc-foot{padding-bottom:calc(100px + env(safe-area-inset-bottom))}
 }`;
 document.head.append(style);
 let helpOpened=false;
 const narrow=matchMedia('(max-width:740px)');
 function mount(){
 const foot=document.querySelector('.nv-home .qf-m3l-footer,.seo-directory .seo-footer');
 if(!foot||foot.classList.contains('qfc-foot'))return;
 const home=!!foot.closest('.nv-home');
 const social=[...foot.querySelectorAll('.qf-social__link,.seo-social')];
 const help=foot.querySelector('[data-support-open]'),plans=foot.querySelector('[data-nav="/como-funciona"]'),contact=foot.querySelector('a[href*="wa.me"]');
 foot.classList.add('qfc-foot');
 foot.innerHTML=`<div class="qfc-inner"><div class="qfc-cols"><div class="qfc-brand"><img class="qfc-logo" src="/assets/qf-logo-branco-20261014.webp" alt="Quem Faz Serviços"><p>Conectando você a profissionais da sua região.</p><div class="qfc-net"></div></div>
 <details><summary>Clientes</summary><a href="/?info=como" ${home?'data-nv-how':''}>Como funciona</a><a href="/#/cliente/pedidos" ${home?'data-action="landing-my-orders"':''}>Meus pedidos</a><a href="/?pedido=1#/auth/cliente/cadastro" ${home?'data-nv-order':''}>Publicar pedido</a></details>
 <details><summary>Profissionais</summary><a href="/para-profissionais/">Área profissional</a><a href="/#/como-funciona">Planos e créditos</a><a href="https://play.google.com/store/apps/details?id=br.app.quemfaz">Baixar o app</a></details>
 <details><summary>Ajuda</summary><a href="https://wa.me/5535998845703">Contato</a><a href="/#/como-funciona">Dúvidas frequentes</a><a href="/?info=sobre" ${home?'data-nv-about':''}>Sobre o Quem Faz</a></details>
 <details data-qf-seo-25dez><summary>Serviços mais pedidos</summary><a href="/servicos/eletricista/santo-andre/">Eletricista em Santo André</a><a href="/servicos/pedreiro/guarulhos/">Pedreiro em Guarulhos</a><a href="/servicos/diarista/santo-andre/">Diarista em Santo André</a><a href="/servicos/diarista/guarulhos/">Diarista em Guarulhos</a><a href="/servicos/manutencao-de-bicicleta/suzano/">Manutenção de bicicleta em Suzano</a><a href="/servicos/manutencao-de-bicicleta/sao-paulo/">Manutenção de bicicleta em São Paulo</a><a href="/servicos/limpeza-de-sofa/sao-bernardo-do-campo/">Limpeza de sofá em São Bernardo do Campo</a><a href="/servicos/diarista/">Diarista perto de você</a><a href="/servicos/">Todos os serviços</a><a href="/servicos/cidades/santo-andre/">Serviços em Santo André</a><a href="/servicos/cidades/guarulhos/">Serviços em Guarulhos</a><a href="/servicos/cidades/sao-bernardo-do-campo/">Serviços em São Bernardo do Campo</a><a href="/servicos/cidades/sao-paulo/">Serviços em São Paulo</a><a href="/servicos/cidades/suzano/">Serviços em Suzano</a></details></div>
 <div class="qfc-legal"><span>© ${new Date().getFullYear()} Quem Faz Serviços</span><a href="/privacidade/">Privacidade</a><a href="/excluir-conta/">Excluir conta</a></div></div>`;
 social.forEach(a=>{
  const ig=a.href.includes('instagram.com');
  a.className='qfc-social';
  a.setAttribute('aria-label',ig?'Instagram':'Facebook');
  a.innerHTML=ig?'<svg viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="qfc-ig" cx="25%" cy="95%" r="100%"><stop stop-color="#ffdf63"/><stop offset=".42" stop-color="#fd513b"/><stop offset=".74" stop-color="#d72492"/><stop offset="1" stop-color="#6242dc"/></radialGradient></defs><rect width="24" height="24" rx="7" fill="url(#qfc-ig)"/><g stroke="white" stroke-width="1.8" fill="none"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17" cy="7" r="1.15" fill="white"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="white" d="M14 24V14h3.2l.5-3.6H14V8c0-1.1.4-1.9 2-1.9h2V3a23 23 0 0 0-3-.2c-3.1 0-5 1.9-5 5.2v2.4H7V14h3v10z"/></svg>';
 });
 foot.querySelector('.qfc-net').append(...social);
 const groups=foot.querySelectorAll('details');
 if(contact)groups[2].querySelector('a').replaceWith(contact);
 if(help){
  help.textContent='Ajuda pelo site';
  groups[2].append(help);
  if(!helpOpened&&new URLSearchParams(location.search).get('info')==='ajuda'){
   helpOpened=true;
   requestAnimationFrame(()=>help.click());
  }
 }else groups[2].insertAdjacentHTML('beforeend','<a href="/?info=ajuda">Ajuda pelo site</a>');
 if(plans){plans.textContent='Planos e créditos';groups[1].querySelectorAll('a')[1].replaceWith(plans)}
 groups.forEach(d=>{d.open=!narrow.matches;d.querySelector('summary').onclick=e=>{if(!narrow.matches)e.preventDefault()}});
 }
 narrow.addEventListener('change',()=>document.querySelectorAll('.qfc-cols details').forEach(d=>d.open=!narrow.matches));
 mount();new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});
})();