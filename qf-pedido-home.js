/* Pedido Fácil: formulário, pedidos e conversas dentro da home existente. */
(function(g){
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const uuid=v=>/^[a-f0-9-]{36}$/i.test(v||'');
 function safeAreas(){const native=!!g.Capacitor?.isNativePlatform?.()||/; wv\)|\bwv\b/.test(g.navigator?.userAgent||'');g.document?.documentElement?.classList?.toggle('qf-native-webview',native);}
 safeAreas();
 const state={tab:'home',mode:'intro',user:null,account:null,selected:null,prof:null,notice:'',pending:null};
 let authSequence=0,authSubscribed=false;
 function accountBar(){
  if(!state.account)return '';
  const a=state.account,initial=String(a.name||'C').trim().slice(0,1).toUpperCase();
  return '<section class="qf-account-strip" aria-label="Conta conectada"><span class="qf-account-initial">'+esc(initial)+'</span><div class="qf-account-person"><small>'+(a.blocked?'Esta conta não é de cliente':a.google?'Conectado com Google':'Cliente conectado')+'</small><strong>Olá, '+esc(a.name)+'</strong></div><div class="qf-account-buttons">'+(a.blocked?'':'<button type="button" data-account-dashboard>Meu painel</button><button type="button" data-account-orders>Meus pedidos</button>')+'<button type="button" data-account-signout>Sair da conta</button></div>'+(a.blocked?'<p class="text--sm" role="alert" style="margin:0;width:100%;color:#9b261c">Para publicar, saia desta conta e entre com seu cadastro de cliente.</p>':'')+'</section>';
 }
 let authBootAttempts=0,authReturnAttempts=0;
 function returningGoogle(){try{return g.sessionStorage?.getItem('qf_google_login_return')==='1';}catch(_){return false;}}
 function pendingPublication(){try{return g.sessionStorage?.getItem('qf_google_publish_pending')==='1';}catch(_){return false;}}
 function setLoginStatus(message){
  const shell=g.document.querySelector('#app-shell[data-route="inicio"] #app-content');
  if(!shell)return;
  let node=shell.querySelector(':scope > #qf-google-login-status');
  if(!node&&message){node=g.document.createElement('p');node.id='qf-google-login-status';node.setAttribute('role','status');shell.prepend(node);}
  if(node){node.textContent=message||'';node.hidden=!message;}
 }
 function paintAccount(){
  // A identificação fica também na revisão; no celular o cabeçalho pode estar fora da tela.
  const review=slot?.querySelector('[data-at-session]');
  if(review){
   const a=state.account;
   review.innerHTML=a?'<span style="display:block;font-weight:750">'+(a.blocked?'Conta de profissional conectada':'Conectado como '+esc(a.name))+'</span><button type="button" data-account-signout style="margin-top:6px;border:0;background:transparent;color:#1458cc;font-weight:800;text-decoration:underline;padding:4px 0;cursor:pointer">Sair da conta</button>'
      :'<span>Seu pedido está preenchido. Entre com Google ou celular ao publicar.</span>';
  }
  const el=slot?.querySelector('[data-home-account]');
  if(el){el.innerHTML=accountBar();el.hidden=!state.account;}
  const home=g.document.querySelector('#app-shell[data-route="inicio"] #app-content');
  if(home){
   let header=home.querySelector(':scope > #qf-connected-header');
   if(!header&&state.account){
    header=g.document.createElement('div');header.id='qf-connected-header';header.className='qf-connected-header';
    header.addEventListener('click',event=>{
     if(event.target.closest('[data-account-dashboard]')){event.preventDefault();dashboard();}
     if(event.target.closest('[data-account-orders]')){event.preventDefault();orders();}
     if(event.target.closest('[data-account-signout]')){event.preventDefault();signOutCustomer();}
    });
    home.prepend(header);
   }
   if(header){header.innerHTML=accountBar();header.hidden=!state.account;}
  }
  // Mostrar a faixa de conta somente uma vez na home (sem repetir dentro do formulário).
  if(el&&home)el.hidden=true;
  if(state.account){
   setLoginStatus('');
   g.document.querySelectorAll('#qf-pedido-facil .qf-home-auth-wrap').forEach(x=>{x.hidden=true;});
  }else{
   g.document.querySelectorAll('#qf-pedido-facil .qf-home-auth-wrap').forEach(x=>{x.hidden=false;});
  }
 }
 function retryAuthReturn(){
  if(!returningGoogle())return;
  if(++authReturnAttempts<=14){
   setLoginStatus('Confirmando sua conta Google...');
   g.setTimeout(refreshAccount,600);
  }else{
   try{g.sessionStorage.removeItem('qf_google_login_return');}catch(_){}
   setLoginStatus('Não foi possível confirmar a sessão Google. Toque em Entrar com Google novamente.');
  }
 }
 async function refreshAccount(){
  const n=++authSequence,c=g.QFCloud?.client;
  if(!c?.auth?.getUser){retryAuthReturn();return;}
  let response;
  try{response=await c.auth.getUser();}catch(_){if(n===authSequence)retryAuthReturn();return;}
  if(n!==authSequence)return;
  if(response.error){retryAuthReturn();return;}
  const auth=response.data?.user;
  if(!auth){
   state.account=null;state.user=null;paintAccount();retryAuthReturn();return;
  }
  let profile=null;
  try{const data=await c.from('qf_profiles').select('id,tipo,nome,telefone,whatsapp').eq('id',auth.id).maybeSingle();if(!data.error)profile=data.data;}catch(_){}
  if(n!==authSequence)return;
  // Uma sessão não-cliente também precisa exibir o botão Sair; nunca escondê-lo.
  if(profile&&profile.tipo!=='cliente'){
   const meta=auth.user_metadata||{};
   state.account={id:auth.id,google:(auth.identities||[]).some(i=>i.provider==='google'),
    profile:false,blocked:true,name:String(meta.full_name||meta.name||profile.nome||'Conta conectada').trim().slice(0,80)};
   paintAccount();return;
  }
  const google=auth.app_metadata?.provider==='google'||(auth.identities||[]).some(i=>i.provider==='google');
  if(!google&&profile?.tipo!=='cliente'){state.account=null;paintAccount();return;}
  const meta=auth.user_metadata||{};
  const profileName=String(profile?.nome||'').trim();
  const realProfileName=profileName&&!profileName.includes('@')?profileName:'';
  state.account={id:auth.id,google:!!google,profile:profile?.tipo==='cliente',
   name:String(realProfileName||meta.full_name||meta.name||meta.given_name||profileName||auth.email?.split('@')[0]||'Cliente').trim().slice(0,80),contact:!!String(profile?.whatsapp||profile?.telefone||'').trim()};
  paintAccount();
  let returned=false;try{returned=returningGoogle();if(returned)g.sessionStorage.removeItem('qf_google_login_return');}catch(_){}
  // Nunca trocar o formulário recuperado por "Meus pedidos" após login Google.
  // Quem digitou o problema na home antes de entrar com Google continua no pedido (texto já restaurado), em vez de cair em "Meus pedidos" vazio.
  if(returned&&state.mode==='intro'&&!pendingPublication()&&!g.QFAtendimento?.hasGoogleDraft?.()&&!g.QFAtendimento?.hasActiveDraft?.()&&!String(state.problem||'').trim()&&!(()=>{try{return !!g.sessionStorage.getItem('qf_home_oauth_draft');}catch(_){return false;}})())dashboard();
 }
 function watchAccount(){
  const c=g.QFCloud?.client;
  if(!c?.auth?.onAuthStateChange){
   if(++authBootAttempts<30)g.setTimeout(watchAccount,300);
   else retryAuthReturn();
   return;
  }
  if(!authSubscribed){
   authSubscribed=true;
   c.auth.onAuthStateChange(event=>{
    if(['SIGNED_IN','SIGNED_OUT','INITIAL_SESSION','USER_UPDATED','TOKEN_REFRESHED'].includes(event))
     g.setTimeout(refreshAccount,0);
   });
  }
  g.setTimeout(refreshAccount,80);
 }
 async function signOutCustomer(){
  const c=g.QFCloud?.client,b=slot?.querySelector('[data-account-signout]');if(!c?.auth?.signOut)return;if(b)b.disabled=true;
  try{const keepDraft=!!g.QFAtendimento?.hasActiveDraft?.()&&state.mode==='form';
   const r=await c.auth.signOut();if(r.error)throw r.error;authSequence++;state.account=null;state.user=null;state.notice='Você saiu da conta.';
   if(keepDraft)showForm('');else{state.mode='intro';intro();selectTab('home');}
   paintAccount();setLoginStatus('');}
  catch(e){state.notice=e.message||'Não foi possível sair.';reset();}
  finally{if(b?.isConnected)b.disabled=false;}
 }
 let slot=null,loading=null,originalNavigate=null,after=null;
 function toolbar(){
  const inHistory=['orders','detail','chat'].includes(state.mode);
  // A conta autenticada já tem "Meus pedidos"; no histórico vazio o CTA para
  // publicar pedido aparece dentro do card, sem repetir botões em cima.
  const showActions=inHistory&&(!state.account||state.mode!=='orders');
  return '<div data-home-account>'+accountBar()+'</div>'+(showActions?'<div class="qf-home-orders__bar">'+(!state.account?'<button type="button" class="btn btn--outline" data-home-orders>Meus pedidos</button>':'')+'<button type="button" class="btn btn--outline" data-home-new>Novo pedido</button></div>':'')+(state.notice?'<p class="qf-home-orders__notice" role="status">'+esc(state.notice)+'</p>':'')+'<div data-home-work></div>';
 }
 function host(){
  if(slot?.isConnected)return slot;
  const anchor=g.document.querySelector('[data-landing-service-form]');if(!anchor)return null;
  const seed=anchor.querySelector('[data-landing-service-search]')?.value||'';if(!state.problem&&seed)state.problem=seed;
  slot=g.document.createElement('section');slot.className='qf-landing-service-search qf-hero-search qf-home-orders';slot.id='qf-pedido-facil';slot.setAttribute('aria-label','Escolha o serviço que você precisa');
  anchor.replaceWith(slot);slot.innerHTML=toolbar();
  slot.addEventListener('click',e=>{if(e.target.closest('[data-qf-professional-signup]')){e.preventDefault();e.stopPropagation();state.mode='intro';state.pending=null;state.selected=null;if(typeof originalNavigate==='function')originalNavigate.call(g,'/auth/profissional/cadastro');else g.location.hash='#/auth/profissional/cadastro';return;}if(e.target.closest('[data-account-signout]')){e.preventDefault();signOutCustomer();return;}if(e.target.closest('[data-account-orders]')){e.preventDefault();orders();return;}if(e.target.closest('[data-account-dashboard]')){e.preventDefault();dashboard();return;}if(!e.target.closest('[data-home-new],[data-home-orders],[data-home-order],[data-home-chats]'))return;if(slot.querySelector('.qf-client-access button:disabled'))return;const cancel=slot.querySelector('[data-access-cancel]');if(cancel)cancel.click();if(e.target.closest('[data-home-new]')){state.notice='';intro();}else if(e.target.closest('[data-home-orders]')){state.notice='';orders();}else if(e.target.closest('[data-home-chats]')){state.notice='Escolha um pedido para acompanhar as conversas.';orders();}else{const order=e.target.closest('[data-home-order]');if(order)detail(order.dataset.homeOrder);}});
  return slot;
 }
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 const serviceCategories=()=>(g.DB?.categories()||[]).filter(c=>c.id!=='cat_outros'&&!/^outros?( servicos?)?$/.test(norm(c.nome))).slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
 function classify(problem){
  const text=norm(problem);
  const furnitureAssembly=/^(?:(?:des|re)?montagem|montador|(?:des|re)?montar)$|\b(?:montador(?:a|es)?|(?:des|re)?monta(?:gem|r))\b.*\b(?:armarios?|moveis|movel|guarda[ -]roupas?|comodas?|estantes?|rack|painel|beliche)\b|\bguarda[ -]roupas?\b/;
  const rules=[
   [/\beletric/,/tomada|disjuntor|curto.circuito|chuveiro|fiacao|energia|eletric/,10],
   [/encanador|hidraul/,/torneira|vazament|cano|descarga|registro|encan|hidraul|pia entup/,11],
   [/desentupid/,/desentup|entupid|esgoto/,12],
   [/pintor|pintura/,/pintar|pintura|tinta|pintor/,12],
   [/serralheir|soldador|soldagem|metalurg/,/soldar|solda|soldagem|portao de ferro|portao de metal|grade de ferro|estrutura metalica|serralheria|corrimao|metalico/,16],
   [/limpeza.*estof|higien.*estof|limpeza.*sofa/,/sofa|estofado|poltrona|colchao|tapete/,12],
   [/diarista|faxineira|limpeza residencial/,/faxina|diarista|faxineira|limpar.*casa|limpeza.*casa|limpeza.*apartamento/,11],
   [/^montador de moveis$/,furnitureAssembly,12],
   [/chaveiro/,/chave|fechadura|porta trancada/,12],
   [/ar.condicionado|refrigeracao/,/ar.condicionado|ar nao gela|ar nao esta gelando|climatiz/,12],
   [/geladeira/,/geladeira|freezer|refrigerador|frigobar/,12],
   [/fogao|micro.ondas/,/fogao|forno|micro.ondas/,12],
   [/maquina de lavar|lavadora/,/lavadora|maquina de lavar/,12],
   [/informatica/,/\b(computador|computadores|notebook|notebooks|laptop|laptops|pc|desktop|impressora|windows|informatica)\b|formatar|formatacao|instalar.*programa|remover.*virus/,16],
   [/celular/,/\b(celular|smartphone|iphone|android)\b/,16],
   [/internet.*redes/,/\b(internet|wi[ -]?fi|roteador|modem)\b|rede.*(cai|lenta|conecta)/,16],
   [/tecnico.*tv.*som/,/\b(tv|televisao|televisor)\b/,16],
   [/pedreir|alvenaria/,/pedreir|reformar|reforma|alvenaria|assentar|azulejo|reboc|chapisc|emboc|argamassa|contrapiso|concret|levantar muro|construir muro|cimento|trocar piso|colocar piso|colocar revestimento/,13],
   [/telhadista|telhado/,/telhado|goteira|telha quebrada/,12],
   [/impermeabiliz/,/impermeabilizar|impermeabilizacao|infiltracao/,12],
   [/jardineiro|jardinagem/,/grama|podar|poda|jardim|jardinagem/,12],
   [/marido de aluguel/,/marido de aluguel|pequenos reparos/,12],
   [/frete|carreto/,/frete|carreto|mudanca|transportar.*movel/,11]
  ];
  return (g.DB?.categories()||[]).filter(c=>c.id!=='cat_outros').map(c=>{const name=norm(c.nome);let score=name===text||name.length>=4&&text.includes(name)?100:0;for(const [category,words,weight] of rules)if(category.test(name)&&words.test(text))score+=weight;return {category:c,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 }
 // Referências por serviço de exemplo. O local é o da fonte, independente do CEP informado.
 const marketEstimates=Object.freeze({
  cat_montador:[200,600,"Montagem de guarda-roupa de 6 portas ou mais","https://vistobra.com.br/precos/marcenaria","São Paulo"],
  cat_diarista:[150,250,"Faxina residencial comum, por diária","https://blog.famyle.com/quanto-custa-uma-diarista/","São Paulo"],
  cat_faxina_pos_obra:[8,23,"Faxina pós-obra, por m²","https://blog.famyle.com/limpeza-pos-obra/","Brasil"],
  cat_limpeza_estofados:[150,250,"Limpeza de sofá de 3 lugares","https://loqal.com.br/servicos/higienizacao-de-estofados/limpeza-de-sofa/sp","São Paulo"],
  cat_caixa_dagua:[150,300,"Limpeza de caixa-d’água residencial de até 1.000 L","https://encanadorsaopaulo.com.br/limpeza-de-caixa-dagua-em-saopaulo/","São Paulo"],
  cat_passadeira:[12,25,"Passar roupas, por hora","https://www.cronoshare.com.br/servicos/passadeira-a-domicilio/sao-paulo/sao-paulo/b/jardim-recanto-do-sol","Brasil"],
  cat_cozinheira:[150,300,"Serviço de cozinheira, por diária","https://widget.getninjas.com.br/familia/cozinheira/sp/sao-paulo","São Paulo"],
  cat_baba:[20,34,"Babá, por hora","https://www.cronoshare.com.br/servicos/babas/sao-paulo/sao-paulo","São Paulo"],
  cat_cuidador_idosos:[225,null,"Plantão diurno de 12 horas para idoso","https://www.auroraconcierge.com.br/precos","São Paulo e Osasco"],
  cat_pedreiro:[250,380,"Mão de obra de pedreiro, por diária","https://www.mougeo.com/diaria-de-pedreiro","São Paulo"],
  cat_eletricista:[100,350,"Instalação de chuveiro elétrico com ponto pronto, mão de obra","https://vistobra.com.br/guias/quanto-cobra-um-eletricista-para-instalar-um-chuveiro","São Paulo"],
  cat_encanador:[50,300,"Troca de torneira, mão de obra","https://vistobra.com.br/guias/quanto-um-encanador-cobra-para-trocar-uma-torneira","São Paulo"],
  cat_pintor:[450,1500,"Pintura de um cômodo","https://loqal.com.br/servicos/pintor/sp","São Paulo"],
  cat_azulejista:[40,90,"Assentamento de piso cerâmico, mão de obra por m²","https://vistobra.com.br/precos/reforma/assentar-piso-ceramico","São Paulo"],
  cat_gesseiro:[110,150,"Forro plano de gesso sem sanca, por m²","https://gessoclean.com.br/blog/quanto-custa-m2-forro-gesso-sp-2026","São Paulo"],
  cat_calheiro:[45,70,"Instalação de calha, mão de obra por metro","https://vistobra.com.br/precos/impermeabilizacao/calha","São Paulo"],
  cat_telhadista:[160,250,"Troca de telhas, por m² de cobertura","https://vistobra.com.br/precos/reforma/trocar-telha","São Paulo"],
  cat_impermeabilizacao:[95,280,"Impermeabilização de laje, por m²","https://hidequelimpermeabilizacao.hidequelservicos.com/blog/quanto-custa-impermeabilizar-laje/","São Paulo"],
  cat_vidraceiro:[250,600,"Instalação de box de vidro já comprado","https://vistobra.com.br/precos/vidracaria/box-de-vidro","São Paulo"],
  cat_marceneiro:[1200,2000,"Móvel planejado em MDF padrão, por metro linear","https://www.estillodesign.com.br/quanto-cobra-um-marceneiro.html","São Paulo"],
  cat_serralheiro:[185,310,"Serviço de serralheria para grade ou portão, por m²","https://vistobra.com.br/precos/carpintaria/grade-e-portao","São Paulo"],
  cat_soldador:[60,150,"Serviço de solda, por hora","https://www.freelasemcrise.com.br/quanto-cobrar/solda-manutencao-metalica","Brasil"],
  cat_toldos_cortinas:[60,150,"Instalação de persiana de rolo simples, por unidade","https://acheioprofissional.com.br/cortinas-e-persianas/sao-paulo","São Paulo"],
  cat_marido_aluguel:[80,150,"Visita para um reparo simples","https://www.workfly.com.br/blog/quanto-cobra-marido-de-aluguel-2026","Capitais brasileiras"],
  cat_jardinagem:[80,230,"Corte de gramado pequeno, por visita","https://vistobra.com.br/precos/jardinagem/cortar-grama","São Paulo"],
  cat_poda_paisagista:[250,500,"Poda de limpeza de árvore pequena","https://www.santoguia.com.br/sao-paulo-sp/podador-de-arvores","São Paulo"],
  cat_piscineiro:[100,200,"Limpeza avulsa de piscina de até 40 m²","https://www.santoazul.com.br/quanto-custa-limpeza-de-piscina","São Paulo"],
  cat_dedetizador:[150,250,"Dedetização de apartamento de até 70 m²","https://loqal.com.br/servicos/dedetizador/sp","São Paulo"],
  cat_desentupidor:[80,350,"Desentupimento de pia","https://vistobra.com.br/guias/quanto-um-encanador-cobra-para-desentupir-uma-pia","São Paulo"],
  cat_gasista:[192,448,"Instalação de fogão a gás","https://gngas.com.br/servicos/instalacao-de-fogao","São Paulo"],
  cat_chaveiro:[150,250,"Abertura de fechadura simples em horário comercial","https://chaveiroemsaopaulo.com.br/blog/quanto-custa-chaveiro-em-saopaulo/","São Paulo"],
  cat_arcondicionado:[350,800,"Instalação de split de 9.000 BTU com tubulação de até 3 m","https://vistobra.com.br/precos/ar-condicionado","São Paulo"],
  cat_antenista:[150,350,"Instalação de antena digital","https://loqal.com.br/servicos/antenista/sp","São Paulo"],
  cat_informatica:[390,390,"Formatação de computador em domicílio com backup","https://nsitservices.com.br/formatacao-de-computador/","São Paulo"],
  cat_celular:[150,1200,"Troca de tela de celular, conforme o modelo","https://loqal.com.br/servicos/celular/sp/sao-paulo","São Paulo"],
  cat_internet_redes:[550,null,"Instalação de um ponto de rede Cat6 certificado","https://eightti.com.br/corporativo/quanto-custa-implantar-rede-cabeada-wifi-controle-acesso-empresa-sp.html","São Paulo"],
  cat_tv_som:[250,600,"Reparo de placa ou fonte de TV","https://loqal.com.br/servicos/televisao/sp","São Paulo"],
  cat_geladeira:[80,150,"Visita para diagnóstico de geladeira","https://geladeirasaopaulo.com.br/blog/conserto-geladeira-quanto-custa-em-sao-paulo/","São Paulo"],
  cat_maquina_lavar:[130,340,"Conserto de máquina de lavar, conforme o defeito","https://www.consertin.com/conserto-de-maquina-de-lavar/sao-paulo","São Paulo"],
  cat_fogao_microondas:[150,320,"Conserto de micro-ondas, por visita","https://loqal.com.br/servicos/eletrodomesticos/sp/sao-paulo","São Paulo"],
  cat_cftv_alarmes:[200,240,"Instalação de câmera de segurança, mão de obra por unidade","https://umclickautomacao.com.br/blog/quanto-custa-instalar-cameras-seguranca-sp.html","São Paulo"],
  cat_automacao_residencial:[80,350,"Instalação de um interruptor inteligente","https://cliquelocal.com.br/blog/automacao-residencial-quanto-custa","Brasil"],
  cat_automacao_industrial:[1500,6000,"Programação de CLP, conforme o projeto","https://www.eletricistanodf.com/post/tabela-de-outros-servicos-eletricos","Distrito Federal"],
  cat_energia_solar:[14000,18000,"Sistema solar residencial de 4 kWp, instalado","https://blog.leadsol.com.br/quanto-custa-energia-solar-residencial-2026/","São Paulo"],
  cat_frete:[150,350,"Carreto urbano de um item","https://www.santoguia.com.br/sao-paulo-sp/carreto-e-mudanca","São Paulo"],
  cat_mudancas:[650,900,"Mudança de kitnet","https://helpmudancas.com.br/quanto-custa-mudanca-sao-paulo/","São Paulo"],
  cat_entregador:[30,null,"Entrega avulsa por motoboy","https://unioexpress.com.br/motoboy.php","São Paulo"],
  cat_motorista:[60,130,"Motorista particular, por hora, com mínimo de 2 horas","https://www.robozin.pro/precos/motorista-particular/sp","São Paulo"],
  cat_guincho:[150,300,"Guincho para carro de passeio, percurso de até 10 km","https://naminharua.com.br/guincho/sp/sao-paulo/","São Paulo"],
  cat_borracheiro:[70,120,"Reparo de furo em pneu","https://loqal.com.br/servicos/borracharia/sp","São Paulo"],
  cat_lava_jato:[48,84,"Lavagem completa de carro hatch","https://www.lavify.com.br/guias/tabela-precos-lavagem-sao-paulo","São Paulo"],
  cat_funileiro:[400,900,"Pintura de uma peça do carro","https://www.santoguia.com.br/sao-paulo-sp/funilaria","São Paulo"],
  cat_mecanico:[180,225,"Serviço de mecânica geral, por atendimento","https://loqal.com.br/precos/mecanica-geral/sp","São Paulo"],
  cat_autoeletrico:[80,180,"Diagnóstico automotivo com scanner","https://www.santoguia.com.br/sao-paulo-sp/auto-eletrica","São Paulo"],
  cat_bateria_auto:[599,null,"Bateria nova de 45 a 60 Ah, com instalação","https://resgatou.com.br/blog/bateria-de-carro-quanto-custa","São Paulo"],
  cat_manicure:[25,40,"Manicure básica, mãos","https://agendexpress.com.br/index.php/precos/manicure/sao-paulo","São Paulo"],
  cat_cabeleireiro:[62.5,100,"Corte de cabelo","https://loqal.com.br/servicos/cabeleireiros/corte/sp","São Paulo"],
  cat_maquiador:[72,400,"Maquiagem social","https://www.domicilioestilos.com.br/tratamentos/maquiagem-social/sao-paulo-sp","São Paulo"],
  cat_costureira:[105,160,"Serviço de costureira, por atendimento","https://www.cronoshare.com.br/servicos/costureira/sao-paulo/sao-paulo/b/prese-za-kostice/","São Paulo"],
  cat_professor:[50,100,"Aula particular de reforço escolar, por hora","https://acheioprofissional.com.br/professor-particular/sao-paulo","São Paulo"],
  cat_personal:[61,103,"Sessão de personal trainer, por hora","https://www.cronoshare.com.br/servicos/personal-trainer/sao-paulo/sao-paulo","São Paulo"],
  cat_adestrador:[150,350,"Sessão de adestramento canino","https://loqal.com.br/servicos/adestrador-de-caes/sp","São Paulo"],
  cat_pet_sitter:[40,60,"Visita domiciliar para cuidar do pet","https://petme.social/br/cuidadores-de-pets/sao-paulo","São Paulo"],
  cat_banho_tosa:[40,70,"Banho de cachorro de pequeno porte","https://naminharua.com.br/banho-e-tosa/sp/sao-paulo/","São Paulo"],
  cat_fotografo:[540,1620,"Cobertura fotográfica de aniversário de 3 horas","https://www.workfly.com.br/servicos/fotografo/sao-paulo","São Paulo"],
  cat_dj_som:[800,1500,"DJ para festa pequena de até 4 horas","https://www.santoguia.com.br/sao-paulo-sp/dj-para-festas","São Paulo"],
  cat_garcom_buffet:[160,330,"Serviço de um garçom para evento de até 6 horas","https://www.robozin.pro/precos/garcom/sp","São Paulo"]
 });
 const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:2,trailingZeroDisplay:'stripIfInteger'});
 const priceRange=(min,max)=>max==null?'A partir de '+money.format(min):max===min?money.format(min):money.format(min)+' a '+money.format(max);
 function openEstimate(){
  if(g.document.getElementById('qf-home-estimate'))return;
  const categories=serviceCategories();
  const currentForm=slot?.querySelector('[data-home-problem]');
  const selectedService=currentForm?.querySelector('#home-service')?.value||state.service
    ||g.QFClientAcquisition?.serviceFromLink(g.location.search);
  const selectedCategory=categories.find(c=>c.id===selectedService||norm(c.nome)===norm(selectedService));
  const previousProblem=currentForm?.querySelector('#home-problem')?.value.trim()||'';
  const dialog=g.document.createElement('dialog');
  dialog.className='qf-estimate';dialog.id='qf-home-estimate';
  dialog.setAttribute('aria-labelledby','qf-estimate-heading');
  dialog.innerHTML=`<div class="qf-estimate-header">
      <h2 id="qf-estimate-heading">Simular preço</h2>
      <button type="button" class="qf-estimate-close" aria-label="Fechar simulador">×</button>
    </div>
    <form class="qf-estimate-form">
      <label>Serviço <select class="input" data-estimate-service required><option value="">Selecione o serviço</option>${categories.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.nome)+'</option>').join('')}</select></label>
      <label>CEP do serviço <input class="input" data-estimate-cep autocomplete="postal-code" inputmode="numeric" maxlength="9" required placeholder="00000-000"></label>
      <button class="btn btn--primary" type="submit" data-estimate-calculate>Ver pré-orçamento</button>
      <div class="qf-estimate-result" data-estimate-result hidden>
        <div role="status"><strong data-estimate-title></strong><p data-estimate-example hidden></p><b data-estimate-amount hidden></b><p data-estimate-note></p></div>
        <a data-estimate-source target="_blank" rel="noopener noreferrer" hidden>Ver fonte do preço</a>
        <button class="btn btn--primary" type="button" data-estimate-request hidden>Solicitar orçamento grátis</button>
      </div>
    </form>`;
  const form=dialog.querySelector('form'), service=form.querySelector('[data-estimate-service]');
  const cep=form.querySelector('[data-estimate-cep]');
  const calculate=form.querySelector('[data-estimate-calculate]'), request=form.querySelector('[data-estimate-request]');
  const result=form.querySelector('[data-estimate-result]'), title=form.querySelector('[data-estimate-title]');
  const amount=form.querySelector('[data-estimate-amount]'), note=form.querySelector('[data-estimate-note]');
  const exampleLabel=form.querySelector('[data-estimate-example]'), source=form.querySelector('[data-estimate-source]');
  let revision=0, draft;
  service.value=selectedCategory?.id||'';
  dialog.querySelector('.qf-estimate-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  function invalidate(){
   revision++;
   draft=null;
   result.hidden=true;
   calculate.disabled=false;
  }
  form.addEventListener('input',invalidate);
  form.addEventListener('change',invalidate);
  form.onsubmit=async event=>{
   event.preventDefault();
   const category=categories.find(c=>c.id===service.value);
   if(!category)return;
   const digits=cep.value.replace(/\D/g,'');
   invalidate();
   const current=revision;
   result.hidden=false;
   amount.hidden=true;
   request.hidden=true;
   exampleLabel.hidden=true;
   source.hidden=true;
   note.textContent='';
   if(digits.length!==8){
    title.textContent='Informe um CEP com 8 números.';
    cep.focus();
    return;
   }
   title.textContent='Consultando valores na sua região…';
   calculate.disabled=true;
   let location, data, unavailable=false;
   try{
    location=await g.QFAtendimento.consultarCep(digits);
    const client=g.QFCloud?.client;
    if(!client)throw Error('Consulta indisponível');
    const response=await client.rpc('qf_pre_orcamento_regional',{p_categoria:category.id,p_cidade:location.cidade,p_uf:location.uf});
    if(response.error)throw response.error;
    data=response.data;
   }catch(_){unavailable=true;}
   if(!dialog.open||current!==revision)return;
   calculate.disabled=false;
   if(!location){
    title.textContent='Não foi possível confirmar o CEP.';
    note.textContent='Confira os dados ou tente novamente.';
    return;
   }
   const min=Number(data?.minimo_centavos),max=Number(data?.maximo_centavos);
   const reference=marketEstimates[category.id];
   if(min>0&&max>=min&&Number.isFinite(max)){
    title.textContent='Valor estimado em '+location.cidade+' / '+location.uf;
    amount.textContent=priceRange(min/100,max/100);
    amount.hidden=false;
    note.textContent='Faixa de serviços da mesma categoria contratados na cidade. O preço do seu pedido depende do orçamento do profissional.';
   }else if(reference){
    const [low,high,example,url,region]=reference;
    title.textContent='Referência de mercado · '+region;
    exampleLabel.textContent=example;
    exampleLabel.hidden=false;
    amount.textContent=priceRange(low,high);
    amount.hidden=false;
    note.textContent='O valor do seu pedido pode variar conforme a região, os detalhes e a proposta do profissional.';
    source.href=url;
    source.hidden=false;
   }else{
    title.textContent=unavailable?'Consulta de preços indisponível agora.':'Ainda não temos uma faixa para '+location.cidade+' / '+location.uf+'.';
    note.textContent='Você pode publicar um pedido grátis na página inicial.';
   }
   if(!amount.hidden){
    draft={category,location};
    request.hidden=false;
   }
   result.scrollIntoView?.({block:'nearest'});
  };
  request.onclick=()=>{
   if(!draft)return;
   const problem=draft.category.id===selectedCategory?.id?previousProblem:'';
   dialog.close();
   selectTab('request');
   if(problem.length>=8){showForm(draft.category.nome,problem,draft);return;}
   intro(problem,draft.category.nome,draft);
   reveal();
   work()?.querySelector('#home-problem')?.focus({preventScroll:true});
  };
  g.document.body.append(dialog);
  dialog.showModal();
  service.focus({preventScroll:true});
 }
 function intro(prefill,service,estimate){
  // Retorno OAuth: formulário salvo é prioridade até o cliente revisar/publicar.
  if(pendingPublication()&&g.QFAtendimento?.hasGoogleDraft?.()){showForm('');return;}
  try{const saved=JSON.parse(sessionStorage.getItem('qf_home_oauth_draft')||'null');if(saved){state.problem=saved.problem;state.service=saved.service;sessionStorage.removeItem('qf_home_oauth_draft');}}catch(_){}
  state.mode='intro';state.notice='';state.selected=null;state.prof=null;if(prefill||estimate)state.problem=prefill;reset();
  const target=work();if(!target)return;
  const categories=serviceCategories();
  if(state.account)g.setTimeout(paintAccount,0);
  target.innerHTML="<section class=\"qf-intent-chooser\" aria-label=\"Escolha como usar o Quem Faz\"><h2>O que você precisa?</h2><div class=\"qf-intent-choices\"><button type=\"button\" class=\"qf-intent-choice qf-intent-choice--client is-selected\" data-home-intent-client aria-label=\"Você está na área de cliente. Ir para o formulário de pedido\"><span class=\"qf-intent-choice__icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\"><path d=\"m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/></svg></span><span class=\"qf-intent-choice__body\"><span class=\"qf-intent-choice__badge\">Você está na área de cliente</span><strong>Preciso contratar um profissional</strong><span>Descreva o problema e publique seu pedido grátis.</span></span><span class=\"qf-intent-choice__arrow\" aria-hidden=\"true\">›</span></button><button type=\"button\" class=\"qf-intent-choice qf-intent-choice--professional\" data-home-intent-prof aria-label=\"Ir para a área de profissionais\"><span class=\"qf-intent-choice__icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\"><path d=\"M4 8V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2M3 9h18v11H3V9Zm6 0V6a3 3 0 0 1 6 0v3M3 13c5 3 13 3 18 0\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span><span class=\"qf-intent-choice__body\"><strong>Quero oferecer meus serviços</strong><span>Sou profissional. Quero me cadastrar para receber oportunidades.</span></span><span class=\"qf-intent-choice__arrow\" aria-hidden=\"true\">›</span></button></div></section>"+'<div class="qf-home-problem-heading"><span class="qf-home-problem-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg></span><h2 class="qf-home-problem-title" id="home-problem-title">Qual serviço você precisa?</h2></div><p class="qf-home-problem-sub">Descreva o serviço e publique grátis. Profissionais interessados poderão entrar em contato com propostas. Você decide se contrata.</p><form class="stack" data-home-problem novalidate><label for="home-service">Serviço<select class="input" id="home-service" required aria-describedby="home-service-error"><option value="">Selecione o serviço</option>'+categories.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.nome)+'</option>').join('')+'</select></label><label for="home-problem">Descreva o que você precisa<textarea class="input" id="home-problem" rows="3" minlength="8" maxlength="1500" required aria-describedby="home-problem-hint home-service-error" placeholder="Ex.: meu computador não liga">'+esc(state.problem||'')+'</textarea></label><p class="text--sm text--secondary" id="home-problem-hint">Explique em uma frase o motivo do chamado. O profissional verá a descrição antes de desbloquear o pedido.</p><p role="alert" id="home-service-error"></p><button class="btn btn--primary" type="submit">Continuar meu pedido grátis</button></form><div class="qf-home-free-note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8C5 8 5 2 8 2c2.5 0 4 3 4 6zm0 0c7 0 7-6 4-6-2.5 0-4 3-4 6z"/></svg><span><strong>Pedido grátis.</strong> Conclua as etapas para enviar aos profissionais.</span></div><div class="qf-home-benefits-inline" aria-label="Benefícios do pedido"><span>Profissionais da sua região</span><span>Compare orçamentos</span><span>Escolha sem obrigação</span></div><div class="qf-home-auth-wrap" style="margin-top:14px;padding-top:12px;border-top:1px solid #e4ebf5"><p class="text--sm" style="margin:0 0 8px;color:#3e5369"><strong>Já publicou um pedido?</strong> Entre para acompanhar. Se você é novo cliente, descreva o problema primeiro.</p><div class="qf-home-auth"><button type="button" class="qf-phone-button" data-home-login-start><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.8 15.8 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.5.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.5 1 1 0 0 1-.2 1z" fill="currentColor"/></svg>Entrar com telefone</button></div></div>';
  const form=target.querySelector('form'),input=form.querySelector('textarea'),select=form.querySelector('select');
  target.querySelector('[data-home-intent-prof]')?.addEventListener('click',e=>{const button=e.currentTarget;if(button.dataset.qfOpening==='1')return;button.dataset.qfOpening='1';button.setAttribute('aria-busy','true');const label=button.querySelector('.qf-intent-choice__body>strong');if(label)label.textContent='Abrindo área profissional...';g.requestAnimationFrame(()=>g.setTimeout(()=>g.navigate('/auth/profissional/login'),0));});
  // O catálogo completo permanece interno. No celular, só aparecem resultados da busca.
  select.hidden=true;select.required=false;select.tabIndex=-1;select.setAttribute('aria-hidden','true');
  select.insertAdjacentHTML('beforebegin','<input class="input" id="home-service-search" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="home-service-results" aria-describedby="home-service-hint home-service-error" placeholder="Ex.: montagem de armário"><div id="home-service-results" role="listbox" aria-label="Serviços encontrados" hidden></div><span class="text--sm text--secondary" id="home-service-hint" role="status">Digite pelo menos 2 letras para buscar.</span>');
  form.querySelector('label[for="home-service"]').htmlFor='home-service-search';
  const search=form.querySelector('#home-service-search'),results=form.querySelector('#home-service-results'),hint=form.querySelector('#home-service-hint');
  target.querySelector('[data-home-intent-client]')?.addEventListener('click',()=>{search.scrollIntoView({block:'center',behavior:'smooth'});search.focus({preventScroll:true});});
  select.closest('label').after(results,hint);search.required=true;
  let active=-1;
  const closeResults=()=>{results.hidden=true;search.setAttribute('aria-expanded','false');search.removeAttribute('aria-activedescendant');active=-1;};
  const pick=category=>{select.value=category.id;search.value=category.nome;search.removeAttribute('aria-invalid');form.querySelector('[role=alert]').textContent='';closeResults();hint.textContent='Serviço selecionado. Você pode digitar para trocar.';};
  const suggest=()=>{
   const query=norm(search.value),tokens=query.split(/[^a-z0-9]+/).filter(Boolean);results.innerHTML='';closeResults();
   if(query.length<2){hint.textContent='Digite pelo menos 2 letras para buscar.';return;}
   const inferred=new Map(classify(query).map(x=>[x.category.id,x.score]));
   const found=categories.map(c=>({category:c,score:norm(c.nome)===query?1000:tokens.length&&tokens.every(t=>norm(c.nome).includes(t))?200:(inferred.get(c.id)||0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,5);
   if(!found.length){hint.textContent='Nenhum serviço encontrado. Tente outro nome ou descreva o aparelho, como computador.';return;}
   results.innerHTML=found.map(({category:c},i)=>'<button class="btn btn--outline" style="display:block;width:100%;text-align:left;margin-top:6px;white-space:normal" type="button" role="option" aria-selected="false" id="home-service-option-'+i+'" data-service-id="'+esc(c.id)+'">'+esc(c.nome)+'</button>').join('');
   results.hidden=false;search.setAttribute('aria-expanded','true');hint.textContent='Toque no serviço correspondente.';
   results.querySelectorAll('button').forEach(b=>b.onclick=()=>pick(categories.find(c=>c.id===b.dataset.serviceId)));
  };
  search.oninput=()=>{select.value='';search.removeAttribute('aria-invalid');form.querySelector('[role=alert]').textContent='';suggest();};
  search.onfocus=()=>{if(!select.value)suggest();};
  search.onkeydown=e=>{const buttons=[...results.querySelectorAll('button')];if(e.key==='Escape'){if(!results.hidden&&form.closest('.qf-order-popup'))e.preventDefault();closeResults();return;}if(results.hidden||!buttons.length)return;
   if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons.forEach((b,i)=>b.setAttribute('aria-selected',String(i===active)));search.setAttribute('aria-activedescendant',buttons[active].id);}
   else if(e.key==='Enter'){e.preventDefault();buttons[active<0?0:active].click();}
  };
  target.querySelector('[data-home-login-start]').onclick=()=>{state.service=select.value;login();};
  if(target.querySelector('[data-home-google]'))target.querySelector('[data-home-google]').onclick=async()=>{state.problem=input.value;state.service=select.value;try{if(g.QFAtendimento?.hasActiveDraft?.()){await g.QFAtendimento.saveDraftForGoogle();sessionStorage.setItem('qf_google_publish_pending','1');}sessionStorage.setItem('qf_home_oauth_draft',JSON.stringify({problem:input.value,service:select.value}));sessionStorage.setItem('qf_google_login_return','1');const r=await g.QFCloud.client.auth.signInWithOAuth({provider:'google',options:{redirectTo:'https://quemfazservico.com.br/?app=1',queryParams:{prompt:'select_account'}}});if(r.error)throw r.error;}catch(e){sessionStorage.removeItem('qf_google_login_return');target.querySelector('[role=alert]').textContent=e.message||'Não foi possível entrar com Google.';}};
  const track=(name,detail)=>{try{g.QFClientAcquisition?.track(name,detail||{},true);}catch(_){}};
  // O card substitui o campo antigo da landing. Leia a campanha aqui também:
  // applyDestination não encontra mais o input antigo depois dessa montagem.
  // Uma escolha explícita ou rascunho sempre prevalece sobre o anúncio.
  const selectedService=service||state.service||g.QFClientAcquisition?.serviceFromLink(g.location.search);
  if(selectedService){const category=categories.find(c=>c.id===selectedService||norm(c.nome)===norm(selectedService));if(category)pick(category);}
  search.addEventListener('focus',()=>track('home_focus'));
  search.addEventListener('input',()=>track('home_type'));
  input.onfocus=()=>track('home_focus');
  input.oninput=()=>{input.removeAttribute('aria-invalid');track('home_type');state.problem=input.value;form.querySelector('[role=alert]').textContent='';};
  select.onchange=()=>{select.removeAttribute('aria-invalid');form.querySelector('[role=alert]').textContent='';};
  const validatedOrder=()=>{const problem=input.value.trim();state.problem=problem;
   // A escolha explícita usa o catálogo dos profissionais, inclusive categorias novas.
   let category=categories.find(c=>c.id===select.value);
   // Permitir serviço inequívoco digitado sem exigir toque na sugestão.
   if(!category){
    const typed=norm(search.value),tokens=typed.split(/[^a-z0-9]+/).filter(Boolean);
    if(typed.length>=3){
     const exact=categories.filter(c=>norm(c.nome)===typed);
     if(exact.length===1)category=exact[0];
     if(!category){
      const byName=categories.filter(c=>tokens.every(t=>norm(c.nome).includes(t)));
      if(byName.length===1)category=byName[0];
      else if(!byName.length){
       const inferred=classify(typed).filter(x=>categories.some(c=>c.id===x.category.id));
       if(inferred[0]?.score>=10&&(!inferred[1]||inferred[0].score-inferred[1].score>=3))category=inferred[0].category;
      }
     }
    }
    if(category)pick(category);
   }
   if(!category){track('validation_error',{error_code:'service'});form.querySelector('[role=alert]').textContent='Digite o serviço e escolha uma das opções encontradas.';search.setAttribute('aria-invalid','true');search.focus();return;}
   if(problem.length<8||problem.length>1500){track('validation_error',{error_code:'description'});form.querySelector('[role=alert]').textContent='Descreva o que precisa ser feito, com 8 a 1.500 caracteres. Ex.: meu computador não liga.';input.setAttribute('aria-invalid','true');input.focus();return;}
   return {category,problem};
  };
  form.onsubmit=e=>{
   e.preventDefault();
   track('home_submit');
   const order=validatedOrder();
   if(order)showForm(order.category.nome,order.problem,estimate);
  };
 }
 function work(){return host()?.querySelector('[data-home-work]');}
 function reveal(){
  const el=host(), popup=el?.closest('.qf-order-popup');
  if(popup?.open){popup.scrollTop=0;return;}
  el?.scrollIntoView({behavior:'auto',block:'start'});
 }
 // A folha global fica inerte atrás de um showModal(). Eleve o mesmo
 // formulário para preservar validações, callbacks e o pedido selecionado.
 function mountCancellation(popup){
  popup.addEventListener('click',event=>{
   const trigger=event.target.closest('[data-action="cancelar-pedido"]');
   if(!trigger)return;
   g.setTimeout(()=>{
    const doc=popup.ownerDocument;
    const overlay=doc.querySelector('#sheet-overlay:not(.is-hidden)');
    if(!popup.open||!popup.isConnected||!overlay||overlay.closest('dialog'))return;
    if(!overlay.querySelector('[data-qf-cancelar]')&&overlay.dataset.confirm!=='true')return;
    const layer=doc.createElement('dialog');
    layer.className='qf-cancel-layer';
    layer.setAttribute('aria-label','Cancelar pedido');
    layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;color:inherit;overflow:hidden';
    const parent=overlay.parentNode;
    let alerts=doc.querySelector('.toast-stack');
    if(!alerts){alerts=doc.createElement('div');alerts.className='toast-stack';alerts.setAttribute('aria-live','polite');}
    doc.body.append(layer);
    layer.append(overlay,alerts);
    function restore(){
     observer.disconnect();
     popup.removeEventListener('close',restore);
     overlay.classList.add('is-hidden');
     parent.append(overlay);
     if(layer.open)layer.close();
     layer.remove();
     if(popup.open&&popup.isConnected){
      popup.append(alerts);
      if(trigger.isConnected)trigger.focus({preventScroll:true});
     }else doc.body.append(alerts);
    }
    const observer=new MutationObserver(()=>{
     if(overlay.classList.contains('is-hidden'))restore();
    });
    observer.observe(overlay,{attributes:true,attributeFilter:['class']});
    layer.addEventListener('cancel',e=>{
     e.preventDefault();
     const dismiss=overlay.querySelector('.sheet__close,button[id$="_cancel"]');
     if(dismiss)dismiss.click();
    });
    popup.addEventListener('close',restore,{once:true});
    try{layer.showModal()}catch(error){restore();throw error}
   },0);
  },true);
  popup.addEventListener('close',()=>{
   const alerts=popup.querySelector(':scope > .toast-stack');
   if(alerts)popup.ownerDocument.body.append(alerts);
  },{once:true});
 }
 function openOrderPopup(service){
  const el=host();if(!el||el.closest('.qf-order-popup'))return;
  const popup=g.document.createElement('dialog');
  popup.className='qf-estimate qf-order-popup';
  popup.setAttribute('aria-labelledby','qf-order-popup-title');
  popup.innerHTML='<div class="qf-estimate-header"><h2 id="qf-order-popup-title" tabindex="-1">Publicar pedido grátis</h2><button type="button" class="qf-estimate-close" aria-label="Fechar pedido grátis">×</button></div>';
  el.before(popup);
  popup.append(el);
  popup.querySelector('button').onclick=()=>popup.close();
  popup.addEventListener('close',()=>{
   if(popup.isConnected){
    popup.before(el);
    el.hidden=['intro','form','login'].includes(state.mode);
   }
   popup.remove();
  },{once:true});
  const resumable=state.mode==='form'&&work()?.querySelector('[data-qf-atendimento-layout], [data-qf-atendimento]');
  if(!resumable&&(state.mode!=='intro'||!work()?.querySelector('[data-home-problem]')||
    (service&&!work()?.querySelector('#home-service')?.value)))intro('',service);
  el.hidden=false;
  mountCancellation(popup);
  popup.showModal();
  popup.querySelector('h2').focus({preventScroll:true});
 }
 function message(text){const node=work();if(node)node.innerHTML='<p role="status">'+esc(text)+'</p>';}
 async function user(){
  let session=null;try{session=await g.QFCloud?.syncForCurrentSession(true);}catch(_){}
  state.user=session?.role==='cliente'?(session.user||g.DB?.clienteById?.(session.userId)):null;
  if(!state.user&&state.account?.profile){const q=await g.QFCloud.client.from('qf_profiles').select('id,tipo,nome').eq('id',state.account.id).maybeSingle();if(!q.error&&q.data?.tipo==='cliente')state.user=q.data;}
  return state.user;
 }
 function list(){return state.user?(g.DB?.state?.requests||[]).filter(r=>r.clienteId===state.user.id).sort((a,b)=>new Date(b.criadoEm||0)-new Date(a.criadoEm||0)):[];}
 function reset(){
  const el=host();if(el){el.hidden=false;el.innerHTML=toolbar();}
  // Durante o pedido, ocultar os catálogos que aparecem logo abaixo do formulário.
  // Não remover do DOM: voltam ao sair do formulário.
  const editing=state.mode==='form'&&!el?.closest('.qf-order-popup');
  g.document.querySelectorAll('.qf-home-services-mobile,.qf-home-services-desktop').forEach(section=>{section.hidden=editing;section.style.display=editing?'none':'';});
}
 // Painel de cliente: só pedidos novos e existentes, sem favoritos nem recontratação.
 async function dashboard(){
  selectTab('home');state.mode='dashboard';state.selected=null;state.prof=null;state.notice='';reset();
  const target=work();if(!target)return;
  if(!state.account)return login();
  target.innerHTML='<p role="status">Carregando seu painel…</p>';
  let rows=[],error=false;
  try{
   await user();rows=list();
   if(state.user?.id){
    const res=await g.QFCloud.client.from('qf_chamados')
      .select('id,titulo,categoria,cidade,bairro,status,criado_em')
      .eq('cliente_id',state.user.id).order('criado_em',{ascending:false}).limit(100);
    if(res.error)throw res.error;
    const existing=new Map(rows.map(x=>[x.id,x]));
    rows=(res.data||[]).map(x=>existing.get(x.id)||{id:x.id,titulo:x.titulo,categoriaId:x.categoria,bairro:x.bairro,cidadeNome:x.cidade,status:x.status,criadoEm:x.criado_em});
   }
  }catch(_){error=true;}
  if(!target.isConnected||state.mode!=='dashboard')return;
  const statuses={aberto:'Buscando profissionais',buscando:'Buscando profissionais',em_negociacao:'Em negociação',cancelado:'Cancelado',concluido:'Concluído',finalizado:'Finalizado'};
  const active=rows.filter(x=>['aberto','buscando','em_negociacao'].includes(x.status)).length,done=rows.filter(x=>['concluido','finalizado'].includes(x.status)).length;
  const value=n=>error?'—':String(n);
  target.innerHTML='<section class="qf-customer-panel" aria-label="Painel do cliente">'+
   '<div class="qf-customer-panel__hero"><div><small>ÁREA DO CLIENTE</small><h2>Olá, '+esc(state.account.name)+'!</h2><p>Acompanhe seus pedidos e converse com profissionais.</p></div><button type="button" class="btn btn--primary" data-home-new>+ Fazer pedido grátis</button></div>'+
   (state.account.google&&!state.account.contact?'<p class="qf-customer-panel__note">Conta Google conectada. Informe seu WhatsApp nas etapas de publicação do primeiro pedido.</p>':'')+
   (error?'<p class="qf-customer-panel__note" role="status">Não foi possível atualizar os pedidos. Tente novamente em Meus pedidos.</p>':'')+
   '<div class="qf-customer-panel__stats"><div><strong>'+value(rows.length)+'</strong><span>Pedidos</span></div><div><strong>'+value(active)+'</strong><span>Em andamento</span></div><div><strong>'+value(done)+'</strong><span>Concluídos</span></div></div>'+
   '<div class="qf-customer-panel__quick"><button type="button" data-home-orders>Meus pedidos</button><button type="button" data-home-chats>Conversas dos pedidos</button></div>'+
   '<div class="qf-customer-panel__recent"><h3>Pedidos recentes</h3>'+
   (rows.length?'<div class="qf-customer-panel__items">'+rows.slice(0,3).map(x=>'<button type="button" data-home-order="'+esc(x.id)+'"><strong>'+esc(x.titulo||'Pedido de serviço')+'</strong><span>'+esc(statuses[x.status]||x.status||'Em acompanhamento')+'</span><small>Ver pedido e chat</small></button>').join('')+'</div><button type="button" class="btn btn--outline" data-home-orders>Ver todos os pedidos</button>':
   '<div class="qf-customer-panel__empty"><strong>Você ainda não publicou um pedido.</strong><p>Publique grátis para receber propostas da sua região.</p><button type="button" class="btn btn--primary" data-home-new>Publicar meu primeiro pedido</button></div>')+
   '</div><p class="qf-customer-panel__foot">O chat fica vinculado ao pedido. Para solicitar outro serviço, publique um novo pedido.</p></section>';
 }
 async function orders(){
  selectTab('orders');
  state.mode='orders';state.selected=null;reset();const target=work();if(!target)return;
  target.innerHTML='<p role="status">Consultando seus pedidos…</p>';
  try{
   if(!await user()){if(state.account?.google){target.innerHTML='<section class="card qf-account-no-orders"><h2>Conta Google conectada</h2><p>Os pedidos desta conta aparecerão aqui depois da primeira publicação.</p><p>Se você publicou usando outra conta com telefone e senha, entre no acesso original. Não é seguro vincular pedidos pelo telefone automaticamente.</p><button class="btn btn--primary" data-home-new>Fazer pedido grátis</button></section>';return;}return login();}
   if(!target.isConnected||state.mode!=='orders')return;
   let rows=list();
   try{const result=await g.QFCloud.client.from('qf_chamados').select('id,titulo,categoria,cidade,bairro,status,criado_em').eq('cliente_id',state.user.id).order('criado_em',{ascending:false}).limit(100);
    if(!result.error&&Array.isArray(result.data)&&result.data.length){const local=new Map(rows.map(x=>[x.id,x]));rows=result.data.map(x=>local.get(x.id)||{id:x.id,titulo:x.titulo,categoriaId:x.categoria,bairro:x.bairro,cidadeNome:x.cidade,status:x.status,criadoEm:x.criado_em});}
   }catch(_){}
   if(!target.isConnected||state.mode!=='orders')return;
   target.innerHTML=rows.length?(state.account?'<div class="qf-home-orders__bar"><button class="btn btn--outline" type="button" data-home-new>+ Novo pedido</button></div>':'')+'<p>Escolha um pedido para acompanhar e conversar nesta página.</p><div class="qf-home-orders__list">'+rows.map(r=>'<button type="button" class="card qf-home-order" data-home-order="'+esc(r.id)+'"><strong>'+esc(r.titulo||g.DB.categoryById(r.categoriaId)?.nome||'Pedido de serviço')+'</strong><span>'+esc(r.endereco?.bairro||r.bairro||'')+' · '+esc(r.endereco?.cidade||r.cidadeNome||g.DB.cityById?.(r.cidadeId)?.nome||'')+'</span><span class="badge">'+esc(({aberto:'Buscando profissionais',buscando:'Buscando profissionais',em_negociacao:'Em negociação',cancelado:'Cancelado',concluido:'Concluído',finalizado:'Finalizado'})[r.status]||r.status)+'</span><span>Ver pedido e conversas</span></button>').join('')+'</div>':'<section class="card" data-home-empty-orders style="border:1px solid #b7cff0;background:#f2f7ff;padding:17px;border-radius:16px;display:grid;gap:10px"><strong style="font-size:18px;color:#1458cc">Seu cadastro está pronto. Falta publicar o pedido!</strong><p style="margin:0">Você está cadastrado como cliente, mas ainda não enviou uma solicitação aos profissionais. Conte o que precisa e publique grátis.</p><button type="button" class="btn btn--primary" data-home-new>Publicar meu primeiro pedido</button><p class="text--sm" style="margin:0">Quer receber pedidos e oferecer serviços? Entre na Área do profissional, não no cadastro de cliente.</p><button type="button" class="qf-empty-prof-cta" data-qf-professional-signup aria-label="Ir para o cadastro de profissionais">Sou profissional — fazer cadastro <span aria-hidden="true">→</span></button></section>';
   g.QFFeedback72?.mount(target, rows, state.user.id);
  }catch(err){message('Não foi possível consultar seus pedidos. '+err.message);}
 }
 function login(){
  state.mode='login';const target=work();if(!target)return;
  target.innerHTML='<h2 class="h3">Já sou cliente</h2><p>Entre com telefone e senha para acompanhar seus pedidos.</p><form class="stack" data-home-login><label>Telefone com DDD<input class="input" name="telefone" type="tel" autocomplete="tel" required></label><button class="btn btn--primary" type="submit">Entrar com telefone</button><p role="alert"></p></form><div data-home-access></div><button type="button" class="btn btn--outline" data-home-back style="margin-top:12px">Voltar ao pedido</button>';
  target.querySelector('[data-home-back]').onclick=()=>g.QFAtendimento?.hasActiveDraft?.()||g.QFAtendimento?.hasGoogleDraft?.()?showForm(''):intro();
  if(target.querySelector('[data-home-google-entry]'))target.querySelector('[data-home-google-entry]').onclick=async e=>{const b=e.currentTarget;b.disabled=true;
   try{g.sessionStorage.setItem('qf_google_login_return','1');const x=await g.QFCloud.client.auth.signInWithOAuth({provider:'google',options:{redirectTo:'https://quemfazservico.com.br/?app=1',queryParams:{prompt:'select_account'}}});if(x.error)throw x.error;}
   catch(err){g.sessionStorage.removeItem('qf_google_login_return');message(err.message||'Não foi possível entrar com Google.');b.disabled=false;}
  };
  const form=target.querySelector('form');form.onsubmit=async e=>{e.preventDefault();if(!form.reportValidity())return;const b=form.querySelector('button');b.disabled=true;try{await g.QFClienteAcesso.authenticate({nome:'',telefone:form.elements.telefone.value,container:target.querySelector('[data-home-access]')});await orders();}catch(err){if(form.isConnected)form.querySelector('[role=alert]').textContent=err.message;}finally{b.disabled=false;}};
 }
 function showForm(service,problem,estimate){
  if(!service&&!g.QFAtendimento?.hasGoogleDraft?.()&&!g.QFAtendimento?.hasActiveDraft?.()){intro();return;}
  if(service&&!serviceCategories().some(c=>norm(c.nome)===norm(service))){intro(problem||service);return;}
  if(service&&String(problem||'').trim().length<8){intro(problem,service,estimate);return;}
  const suggestions=g.document.querySelector('[data-landing-service-suggestions]');if(suggestions)suggestions.hidden=true;
  selectTab('request');
  state.mode='form';state.service=service;state.selected=null;state.prof=null;state.notice='';reset();
  try{g.sessionStorage.removeItem('qf_pending_category');}catch(_){}
  const target=work();if(!target)return;
  target.innerHTML=g.QFAtendimento.html();
  g.QFAtendimento.mount(target,{embedded:true,service,problem:estimate?problem:problem||state.problem,estimate},state.user);reveal();
 }
 async function detail(id,refresh=true){
  if(!uuid(id))return;
  state.mode='detail';state.selected=id;state.prof=null;reset();const target=work();if(!target)return;
  target.innerHTML='<p role="status">Carregando seu pedido…</p>';
  try{
   if(refresh&&!await user())return login();
   const request=g.DB.requestById(id);if(!request||request.clienteId!==state.user?.id)throw Error('Entre com a conta que publicou este pedido.');
   if(!target.isConnected||state.selected!==id)return;
   const params={id};target.innerHTML=g.Screens.clientePedidoDetalheRender(params,state.user);
   const view=target.querySelector('.view');
   if(view){
    const conversations=view.querySelector('[data-qf-client-conversations]');if(conversations)conversations.remove();
    const heading=view.querySelector(':scope > .row-between');if(heading)heading.remove();
    const extra=g.document.createElement('details');extra.className='qf-home-more';
    const summary=g.document.createElement('summary');summary.textContent='Detalhes e opções do pedido';extra.append(summary);
    while(view.firstChild)extra.append(view.firstChild);
    if(heading)view.append(heading);
    const help=g.document.createElement('p');help.className='text--sm text--secondary';help.textContent='Converse com os profissionais e confirme a conclusão por aqui.';view.append(help);
    if(conversations)view.append(conversations);
    view.append(extra);
   }

   after?.call(g.Screens,'/cliente/pedido/:id',target,params,state.user);
  }catch(err){message('Seu pedido continua salvo. '+err.message);}
 }
 async function chat(id,profId){
  if(!uuid(id)||!uuid(profId))return;
  state.mode='chat';state.selected=id;state.prof=profId;reset();const target=work();if(!target)return;
  target.innerHTML='<p role="status">Abrindo conversa…</p>';
  try{
   if(!await user())return login();const request=g.DB.requestById(id);if(!request||request.clienteId!==state.user.id)throw Error('Você não tem acesso a este pedido.');
   if(!target.isConnected||state.selected!==id||state.prof!==profId)return;
   const params={id,profId};target.innerHTML='<button type="button" class="btn btn--outline" data-home-order="'+esc(id)+'">Voltar ao pedido</button>'+g.Screens.clienteChatRender(params,state.user);
   after?.call(g.Screens,'/cliente/chat/:id/:profId',target,params,state.user);
  }catch(err){message(err.message);}
 }
 function openPath(path){
  const action=String(path||'');state.pending=action;if(inlinePath((g.location.hash||'').slice(1)))g.history.replaceState(null,'',g.location.pathname+g.location.search+'#/');
  if(!host()){
   // A única navegação é entre estados da própria index; pedidos e chats não recebem outra URL.
   originalNavigate('/',true);return;
  }
  execute(action);reveal();
 }
 function execute(path){
  state.pending=null;let m;
  if(path==='/cliente/home')dashboard();
   else if((m=path.match(/^\/cliente\/chat\/([^/]+)\/([^/]+)$/)))chat(m[1],m[2]);
  else if((m=path.match(/^\/cliente\/pedido\/([^/]+)$/)))detail(m[1]);
  else if((m=path.match(/^\/auth\/cliente\/(verificar|redefinir)\/([^/]+)$/))){state.mode='token';state.tokenPath=path;reset();const node=work();node.innerHTML='<div data-client-token data-kind="'+esc(m[1])+'" data-token="'+esc(m[2])+'"></div>';g.QFClienteAcesso.tokenPage();}
  else if(path==='/auth/cliente/login')login();
  else if(path==='/auth/cliente/cadastro'||path.startsWith('/cliente/novo-pedido')){
   let catId;try{catId=g.sessionStorage.getItem('qf_pending_category');}catch(_){}
   const linked=g.QFClientAcquisition?.serviceFromLink(g.location.search);
   const selected=g.DB.categoryById(path.startsWith('/cliente/novo-pedido/')?decodeURIComponent(path.split('/').pop()):catId||linked);
   if(selected)showForm(selected.nome,'');else intro(g.QFHomeDraft?.service);
  }
  else orders();
 }
 function inlinePath(path){return /^\/auth\/cliente\/(verificar|redefinir)\//.test(path||'')||path==='/auth/cliente/cadastro'||path==='/auth/cliente/login'||/^\/cliente\/(home|pedidos|pedido\/|chat\/|novo-pedido)/.test(path);}
 async function published(req,owner){
  try{g.sessionStorage.removeItem('qf_google_publish_pending');}catch(_){}
  state.user=owner;state.notice='Pedido publicado! Estamos buscando profissionais para você.';state.mode='detail';state.selected=req.id;
  try{await detail(req.id,false);reveal();}catch(err){reset();message('Pedido publicado. Toque em Meus pedidos para atualizar o acompanhamento.');}
 }
 function selectTab(key){
  state.tab=key;
  const selectors={home:'[data-nav="/"]',services:'[data-home-services]',request:'[data-action="landing-all-services"]',orders:'[data-action="landing-my-orders"]',help:'[data-support-open]'};
  const nav=g.document.querySelector('.qf-home-nav');if(!nav)return;
  nav.querySelectorAll('button').forEach(b=>b.removeAttribute('aria-current'));
  nav.querySelector(selectors[key]||selectors.home)?.setAttribute('aria-current','page');
 }
 function placeServices(){
  const anchor=host();if(!anchor)return;
  const publish=g.document.querySelector('.qf-approved-picker [data-action="landing-all-services"]');
  publish?.setAttribute('aria-haspopup','dialog');
  if(publish&&!publish.closest('.qf-approved-picker-actions')){
   const actions=g.document.createElement('div');
   actions.className='qf-approved-picker-actions';
   const button=g.document.createElement('button');
   button.type='button';
   button.className='qf-approved-cta qf-estimate-home';
   button.textContent='Simular preço';
   button.setAttribute('aria-haspopup','dialog');
   button.addEventListener('click',openEstimate);
   publish.before(actions);
   actions.append(publish,button);
  }
  const copy=g.document.querySelector('.qf-landing-copy');
  if(copy&&!copy.querySelector('.qf-home-visual')){
   const visual=g.document.createElement('div');visual.className='qf-home-visual';
   copy.prepend(visual);
   copy.querySelectorAll('.qf-hero2-head,.qf-brand-tagline,.qf-customer-sub,.qf-play-badge--hero').forEach(el=>visual.append(el));
   const description=visual.querySelector('.qf-customer-sub');
   if(description)description.insertAdjacentHTML('afterend','<aside class="qf-contact-privacy" aria-label="Privacidade do seu contato"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 7v6c0 5 9 9 9 9s9-4 9-9V7l-9-4Z"/><path d="m8 12 3 3 5-6"/></svg><p><strong>Seu contato não fica público.</strong><span>Ele é liberado apenas aos profissionais que desbloqueiam seu pedido. Você decide quem contratar.</span></p></aside>');
   visual.insertAdjacentHTML('beforeend',"<section class=\"qf-client-benefits\" aria-label=\"Vantagens para quem contrata\"><h2>Mais praticidade <em>para você</em></h2><p class=\"qf-client-benefits__lead\">Encontre profissionais da sua região, sem complicação.</p><div class=\"qf-client-benefits__list\"><article><span class=\"qf-client-benefits__icon\" aria-hidden=\"true\">✓</span><div><strong>Publique seu pedido grátis</strong><p>Descreva o serviço que precisa, sem pagar para publicar.</p></div></article><article><span class=\"qf-client-benefits__icon\" aria-hidden=\"true\">✓</span><div><strong>Receba contatos da sua região</strong><p>Profissionais compatíveis podem desbloquear o pedido e apresentar propostas.</p></div></article></div><p class=\"qf-client-benefits__footer\">Você escolhe o profissional. Publicar o pedido é sempre grátis.</p></section>");
  }
  const mobile=g.document.querySelector('.qf-mobile-services')?.closest('section');
  const desktop=g.document.querySelector('#qf-sec-servicos');
  if(mobile){mobile.classList.add('qf-home-services-mobile');anchor.after(mobile);}
  if(desktop){desktop.classList.add('qf-home-services-desktop');anchor.after(desktop);}
 }
 function bindHome(){
  safeAreas();
  if(!host())return;
  placeServices();selectTab(state.tab);
  // Iniciar acompanhamento do Google ANTES de restaurar o formulário.
  // Antes, o retorno OAuth saía daqui e nunca exibia nome / Sair da conta.
  watchAccount();
  if(g.QFAtendimento?.hasGoogleDraft?.()||(pendingPublication()&&g.QFAtendimento?.hasActiveDraft?.())){showForm('');return;}
  if(g.location.hash==='#/cliente/home')g.history.replaceState(null,'',g.location.pathname+g.location.search+'#/');
  const action=state.pending;
  if(action){execute(action);if(action==='/auth/cliente/cadastro'||action.startsWith('/cliente/novo-pedido')){reveal();[120,400,900,1800].forEach(ms=>g.setTimeout(()=>{const f=host();if(f&&g.scrollY<f.getBoundingClientRect().top+g.scrollY-40)reveal();},ms));}}
  else if(state.mode==='token')execute(state.tokenPath);
  else if(state.mode==='login')login();
  else if(state.mode==='form')showForm(state.service,state.problem);
  else if(state.mode==='intro'){
   intro();
   if (slot?.closest('.qf-approved-client') && !slot.closest('.qf-order-popup') && !state.problem && !state.service &&
       !g.QFClientAcquisition?.serviceFromLink(g.location.search)) slot.hidden=true;
  }
  else if(state.mode==='dashboard')dashboard();
  else if(state.mode==='chat'&&state.selected&&state.prof)chat(state.selected,state.prof);
  else if(state.mode==='detail'&&state.selected)detail(state.selected);
  else intro();
 }
 function install(){
  if(!g.PROAKI_APP||!g.Screens?.landing||!g.QFClienteAcesso||!g.QFAtendimento)return false;
  if(g.QFPedidoHome.installed)return true;g.QFPedidoHome.installed=true;
  const css=g.document.createElement('style');css.textContent='.qf-hero-search .qf-service-suggestions{position:static;max-height:220px;overflow:auto;margin-top:6px}.qf-home-orders{width:100%;max-width:100%;margin:0;padding:18px;border:1px solid #dce6f3;background:#fff;border-radius:20px;scroll-margin-top:14px;min-width:0;box-sizing:border-box}.qf-home-problem-title{font-size:22px;line-height:1.25;color:#1458cc;margin:0 0 6px}.qf-home-problem-sub{font-size:15px;color:#46566b;margin:0 0 14px}.qf-home-orders textarea{min-height:96px!important;height:auto!important;box-sizing:border-box;max-width:100%;width:100%;font-size:16px;resize:vertical}.qf-home-type-options{display:grid;gap:8px;margin-top:8px}.qf-home-orders__bar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}.qf-home-orders__bar h2{font-size:21px;color:#1458cc;margin:0}.qf-home-orders__bar>div{display:flex;gap:8px;flex-wrap:wrap}.qf-home-orders .btn{min-height:44px;white-space:normal}.qf-home-orders__notice{padding:12px;border-radius:12px;background:#eef5ff;color:#1458cc;font-weight:700}.qf-home-orders__list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}.qf-home-order{display:grid;gap:7px;text-align:left;width:100%;color:#173150;cursor:pointer}.qf-home-order>strong{font-size:18px}.qf-home-orders .view{min-height:0!important;max-width:100%;width:100%;padding:0!important;margin:0!important;box-sizing:border-box}.qf-home-orders [data-qf-atendimento-layout]{min-height:0!important;padding:0!important;justify-content:flex-start!important}.qf-home-orders .qf-chat-view{height:auto!important;min-height:0!important;padding:0!important}.qf-home-orders .qf-chat-list{max-height:50vh;overflow:auto;min-height:140px}.qf-home-orders .qf-chat-composer{position:static!important}.qf-home-orders [data-qf-atendimento]{box-shadow:none!important;border:0!important}.qf-home-orders [data-home-work]{min-width:0}.qf-home-orders .view>.row-between,.qf-home-orders .view>.row-between>.row{flex-wrap:wrap;gap:8px;max-width:100%}.qf-home-orders .qf-conversation-card .btn-row{display:grid!important;grid-template-columns:1fr!important}.qf-home-orders .qf-conversation-card .btn-row .btn{font-size:14px!important;padding:10px!important;word-break:normal!important;overflow-wrap:normal!important}.qf-home-orders .qf-cli-vagas__barras .is-on{background:#1469d2}.qf-home-more{border:1px solid #dce6f3;border-radius:12px;padding:12px;margin-top:12px}.qf-home-more>summary{color:#1458cc;font-weight:700;cursor:pointer}.qf-home-orders__bar .btn{font-size:13px;padding:9px 12px}@media(max-width:600px){.qf-home-orders{margin:0;padding:14px}.qf-home-orders__bar{gap:10px}.qf-home-orders__bar h2{font-size:19px}}';g.document.head.appendChild(css);
  css.textContent += '#app-shell .qf-contact-privacy{display:flex;align-items:flex-start;gap:12px;box-sizing:border-box;width:100%;min-width:0;margin:16px 0 18px;padding:16px;border:1px solid #35506e;border-radius:16px;background:#173250;color:#fff;text-align:left}#app-shell .qf-contact-privacy>svg{flex:none;width:34px;height:38px;color:#53c0ff;margin-top:2px}#app-shell .qf-contact-privacy p{margin:0;min-width:0;line-height:1.5;font-size:14px;color:#edf5ff}#app-shell .qf-contact-privacy strong{display:block;margin-bottom:4px;color:#fff;font-size:16px;line-height:1.35;font-weight:800}#app-shell .qf-contact-privacy span{display:block;overflow-wrap:anywhere}@media(max-width:380px){#app-shell .qf-contact-privacy{padding:13px;gap:10px}}';
  css.textContent += '.qf-connected-header{margin:0 auto 14px;max-width:1200px;width:calc(100% - 24px);box-sizing:border-box}.qf-connected-header .qf-account-strip{border-color:#ffbf77;box-shadow:0 5px 14px #111c2e24;background:#fff}#qf-google-login-status{margin:10px 12px 14px;padding:12px 14px;background:#fff5e9;color:#7b4008;font-weight:700;border:1px solid #f6c88b;border-radius:12px}#qf-pedido-facil .qf-home-auth-wrap[hidden]{display:none!important}';
  css.textContent += '#qf-pedido-facil [data-home-empty-orders] .qf-empty-prof-cta{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;max-width:100%;min-height:52px;padding:12px 16px;box-sizing:border-box;border:2px solid #e87900;border-radius:12px;background:#fff5e8;color:#143f74;font:inherit;font-size:15px;font-weight:800;line-height:1.35;text-align:center;white-space:normal;cursor:pointer;box-shadow:0 2px 5px #102f5412}#qf-pedido-facil [data-home-empty-orders] .qf-empty-prof-cta:hover{background:#ffe8ca;border-color:#c96300}#qf-pedido-facil [data-home-empty-orders] .qf-empty-prof-cta:active{transform:translateY(1px)}#qf-pedido-facil [data-home-empty-orders] .qf-empty-prof-cta:focus-visible{outline:3px solid #165cd3;outline-offset:3px}#qf-pedido-facil [data-home-empty-orders] .qf-empty-prof-cta span{font-size:22px;line-height:1}';
  css.textContent += '.qf-customer-panel{display:grid;gap:16px;color:#163655}.qf-customer-panel__hero{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;background:linear-gradient(120deg,#103e77,#1969cb);border-radius:17px;padding:22px;color:white}.qf-customer-panel__hero small{font-size:11px;font-weight:800;letter-spacing:.12em;color:#d0e6ff}.qf-customer-panel__hero h2{margin:7px 0;font-size:26px;color:white}.qf-customer-panel__hero p{margin:0;color:#e7f1ff}.qf-customer-panel__hero .btn{background:#ff891c!important;color:#152c4a!important;border-color:#ff891c!important}.qf-customer-panel__stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.qf-customer-panel__stats div{background:#f5f9ff;border:1px solid #dce8f7;border-radius:14px;padding:15px 8px;display:grid;gap:6px;text-align:center}.qf-customer-panel__stats strong{font-size:25px;color:#175eac}.qf-customer-panel__stats span{font-size:12px;font-weight:750;color:#496986}.qf-customer-panel__quick{display:grid;grid-template-columns:1fr 1fr;gap:10px}.qf-customer-panel__quick button{background:white;border:1px solid #bcd5f5;color:#155aa2;border-radius:12px;padding:16px;font:800 14px Inter,system-ui,sans-serif;text-align:left;cursor:pointer}.qf-customer-panel__recent{display:grid;gap:12px}.qf-customer-panel__recent h3{margin:0;color:#123e72;font-size:19px}.qf-customer-panel__items{display:grid;gap:9px}.qf-customer-panel__items button{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:white;border:1px solid #dce7f2;border-radius:12px;padding:14px;color:#163655;text-align:left;cursor:pointer}.qf-customer-panel__items button strong{flex:1;min-width:130px}.qf-customer-panel__items button span{font-size:12px;border-radius:25px;background:#eaf3ff;color:#165ca0;padding:6px 8px}.qf-customer-panel__items button small{color:#175dae;font-weight:750}.qf-customer-panel__empty{display:grid;gap:10px;background:#f6faff;border:1px dashed #b3d0ed;border-radius:14px;padding:20px}.qf-customer-panel__empty p{margin:0}.qf-customer-panel__empty .btn{justify-self:start}.qf-customer-panel__note{background:#f0f7ff;border:1px solid #bcd5f5;border-radius:12px;padding:12px;font-size:14px;margin:0}.qf-customer-panel__foot{color:#5b7591;font-size:13px;margin:0}@media(max-width:520px){.qf-customer-panel__hero .btn{width:100%}.qf-customer-panel__quick{grid-template-columns:1fr}.qf-account-buttons{grid-template-columns:repeat(3,minmax(0,1fr))!important}.qf-account-buttons button{font-size:12px;padding:9px 5px!important}}';
   css.textContent += '.qf-account-strip{display:flex;align-items:center;flex-wrap:wrap;gap:11px;padding:12px;margin-bottom:15px;border:1px solid #bcd5f7;border-radius:15px;background:#eff6ff;color:#12345e}.qf-account-initial{width:42px;height:42px;flex:none;display:grid;place-items:center;border-radius:50%;background:#1466d1;color:white;font-weight:800;font-size:18px}.qf-account-person{display:grid;gap:3px;min-width:115px;flex:1}.qf-account-person small{color:#42638b;font-size:12px}.qf-account-person strong{font-size:17px;color:#123969}.qf-account-buttons{display:flex;gap:7px}.qf-account-buttons button{padding:10px 12px;border:1px solid #aac6ed;border-radius:10px;background:#fff;color:#1452a2;font-weight:750;cursor:pointer}.qf-account-buttons button:last-child{background:transparent;color:#3e536c}.qf-home-orders [data-home-account][hidden]{display:none}.qf-account-no-orders{padding:17px;border-radius:15px;border:1px solid #bcd5f7;background:#f3f8ff}@media(max-width:520px){.qf-account-buttons{width:100%;display:grid;grid-template-columns:1fr 1fr}.qf-account-buttons button{min-height:44px}}';
   css.textContent += '.qf-public-faq{margin-top:12px;padding:16px 18px;border:1px solid #d7e2f1;border-radius:16px;background:#fff;text-align:left;box-shadow:0 4px 14px #142e4b0c}.qf-public-faq[hidden]{display:none!important}.qf-public-faq h3{font-size:19px;margin:0 0 10px;color:#102f5c}.qf-public-faq p{margin:0 0 12px;line-height:1.55;font-size:14px;color:#33465b}.qf-public-faq p:last-child{margin-bottom:0}.qf-play-badge--hero{display:none!important}.qf-play-link{margin-top:14px}';
  css.textContent += `
   .qf-approved-picker-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:min(100%,380px);margin-inline:auto}
   .qf-approved-picker .qf-approved-picker-actions .qf-approved-cta{box-sizing:border-box;width:100%;min-height:44px;margin:0;padding:8px 6px;border-radius:10px;background:linear-gradient(#c64b00,#b84300);font-size:clamp(13px,3.5vw,15px);line-height:1.2;white-space:normal;cursor:pointer}
   .qf-approved-picker .qf-approved-picker-actions .qf-approved-cta:hover{background:#a63e00}
   .qf-approved-picker-actions .qf-approved-cta svg{display:none}
   .qf-approved-picker-actions .qf-estimate-home{animation:qf-estimate-notice .85s ease-out 1}
   dialog.qf-estimate{box-sizing:border-box;width:min(430px,calc(100% - 24px));max-height:min(640px,calc(100dvh - 24px));margin:auto;padding:16px 18px 20px;overflow:auto;overscroll-behavior:contain;border:1px solid #cddff1;border-radius:16px;background:#fff;color:#153753;box-shadow:0 14px 50px #0d233b45}
   dialog.qf-estimate::backdrop{background:#0b203c8c}
   dialog.qf-order-popup{width:min(520px,calc(100% - 24px));max-height:calc(100dvh - 24px)}
   .qf-order-popup #qf-pedido-facil{margin:0!important;padding:0!important;border:0!important;border-radius:0;box-shadow:none!important;max-width:none}
   .qf-order-popup :is(.qf-intent-chooser,.qf-home-problem-heading,.qf-home-free-note,.qf-home-benefits-inline,.qf-at-topo){display:none!important}
   .qf-order-popup #qf-pedido-facil [data-home-problem]{max-width:none}
   .qf-order-popup #qf-pedido-facil :is([data-home-problem],[data-qf-atendimento-layout]) .btn{max-width:100%}
   .qf-estimate-header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
   .qf-estimate-header h2{margin:0;font-size:22px;color:#12375d}
   .qf-estimate-close{flex:none;width:44px;height:44px;border:0;border-radius:8px;background:#f0f5fb;color:#153753;font:inherit;font-size:25px;line-height:1;cursor:pointer}
   .qf-estimate-form,.qf-estimate-result{display:grid;gap:10px}
   .qf-estimate :is(input,select,.btn){box-sizing:border-box;width:100%;min-height:44px;font-size:16px}
   .qf-estimate :is(label,strong){font-weight:700}
   .qf-estimate label .input{display:block;margin-top:4px}
   .qf-estimate [hidden]{display:none!important}
   .qf-estimate p{margin:0;font-size:14px;line-height:1.45}
   .qf-estimate-result{padding:12px;border-radius:10px;background:#f5f9ff}
   .qf-estimate-result b{display:block;margin:4px 0;font-size:clamp(22px,5vw,30px);color:#124a88}
   .qf-estimate-result a{width:fit-content;color:#1256a6;text-decoration:underline;font-size:14px}
   @keyframes qf-estimate-notice{0%,100%{box-shadow:0 0 0 0 #f58a273b}45%{box-shadow:0 0 0 5px #f58a273b}}
   @media(prefers-reduced-motion:reduce){.qf-approved-picker .qf-estimate-home{animation:none}}
  `;
  originalNavigate=g.navigate;
  g.navigate=function(path,replace){if(inlinePath(path)){openPath(path);return;}return originalNavigate.apply(this,arguments);};
  const oldHome=g.Screens.clienteHomeRender;g.Screens.clienteHomeRender=()=>g.Screens.landing();
  after=g.Screens.afterRender;const anon=g.Screens.afterRenderAnon;
  g.Screens.afterRender=function(pattern,content,params,current){if(pattern==='/cliente/home'){state.user=current;bindHome();return;}return after?.apply(this,arguments);};
  g.Screens.afterRenderAnon=function(pattern){const result=anon?.apply(this,arguments);if(pattern==='/')bindHome();return result;};
  g.document.addEventListener('submit',e=>{if(!e.target.matches('[data-landing-service-form]'))return;e.preventDefault();e.stopImmediatePropagation();const value=e.target.querySelector('[data-landing-service-search]')?.value.trim();showForm(value);},true);
  g.document.addEventListener('click',e=>{
   const menuButton=e.target.closest('.qf-approved-mobile-menu nav button');
   if(menuButton)menuButton.closest('details').open=false;
   const navButton=e.target.closest('.qf-home-nav button');
   if(navButton){selectTab(navButton.hasAttribute('data-home-services')?'services':navButton.hasAttribute('data-support-open')?'help':navButton.dataset.action==='landing-my-orders'?'orders':navButton.dataset.action==='landing-all-services'?'request':'home');if(navButton.dataset.nav==='/'){e.preventDefault();e.stopImmediatePropagation();state.notice='';intro();reveal();return;}}
   // O formulário antigo é substituído na home; seus atalhos precisam apontar ao card atual.
   if(e.target.closest('[data-desk-other]')){e.preventDefault();e.stopImmediatePropagation();selectTab('request');state.problem='';intro();reveal();g.setTimeout(()=>{const f=host()?.querySelector('#home-service-search');f?.focus();},80);return;}
   const service=e.target.closest('[data-desk-service],[data-landing-cat]');
   if(service){e.preventDefault();e.stopImmediatePropagation();selectTab('request');const cat=g.DB.categoryById(service.dataset.landingCat);const name=cat?.nome||service.dataset.deskService;g.document.querySelectorAll('[data-desk-service],[data-landing-cat]').forEach(b=>{const c=g.DB.categoryById(b.dataset.landingCat);b.setAttribute('aria-pressed',String((c?.nome||b.dataset.deskService)===name));});state.problem='';intro('',name);reveal();g.setTimeout(()=>{host()?.querySelector('form textarea')?.focus();},80);return;}
   const start=e.target.closest('[data-home-services],[data-action="landing-all-services"]');
   if(start){e.preventDefault();e.stopImmediatePropagation();if(start.hasAttribute('data-home-services')&&start.closest('.qf-home-nav')){const nvServices=g.document.querySelector('#nv-servicos');if(nvServices){nvServices.scrollIntoView({block:'start',behavior:'smooth'});return;}const services=g.document.querySelector('.qf-approved-picker,.qf-mobile-services');if(services)services.closest('section').scrollIntoView({block:'start'});else{g.document.querySelector('.qf-landing-body')?.scrollIntoView({block:'start'});setTimeout(()=>g.document.querySelector('.qf-mobile-services')?.closest('section').scrollIntoView({block:'start'}),180);}return;}const linked=g.QFClientAcquisition?.serviceFromLink(g.location.search);const name=g.DB.categoryById(linked)?.nome;if(start.dataset.action==='landing-all-services'){selectTab('request');openOrderPopup(name);}else{intro('',name);reveal();}return;}
   const button=e.target.closest('[data-action="landing-my-orders"],[data-nav],a[href*="#/cliente/"],a[href*="#/auth/cliente/"]');if(!button)return;
   const path=button.dataset.nav||button.getAttribute('href')?.split('#')[1];
   if(button.dataset.action==='landing-my-orders'||inlinePath(path)){e.preventDefault();e.stopImmediatePropagation();openPath(button.dataset.action==='landing-my-orders'?'/cliente/pedidos':path);}
  },true);

  // Atalhos públicos: não reutilizar o estado de pedidos do cliente para entrar como profissional.
  g.document.addEventListener('click',function(e){
    const professional=e.target.closest?.('.qf-home-prof-btn[data-nav="/auth/profissional/login"]');
    if(professional){
      e.preventDefault();e.stopImmediatePropagation();
      state.mode='intro';state.pending=null;state.selected=null;
      professional.setAttribute('aria-busy','true');
      const label=professional.querySelector('.qf-prof-short');
      if(label)label.textContent='Abrindo...';
      g.requestAnimationFrame(()=>g.setTimeout(()=>{
        if(typeof originalNavigate==='function')originalNavigate.call(g,'/auth/profissional/login');
        else g.location.hash='#/auth/profissional/login';
      },0));
      return;
    }
    const pricing=e.target.closest?.('button[data-nav="/como-funciona"]');
    if(!pricing)return;
    e.preventDefault();e.stopImmediatePropagation();
    let info=g.document.getElementById('qf-precos-duvidas');
    if(!info){
      info=g.document.createElement('section');
      info.id='qf-precos-duvidas';info.className='qf-public-faq';
      info.setAttribute('aria-label','Preços, planos e dúvidas');
      info.innerHTML='<h3>Preços, planos e dúvidas</h3>'+
        '<p><strong>Para clientes:</strong> publicar um pedido é grátis. Até quatro profissionais podem desbloquear o contato.</p>'+
        '<p><strong>Para profissionais:</strong> você pode criar um cadastro gratuito para conhecer a plataforma. O acesso aos contatos de clientes depende de desbloqueios pagos; os valores e as condições são apresentados no painel. O cadastro gratuito e o Avulso têm preços de desbloqueio diferentes.</p>'+
        '<p><strong>Contratação:</strong> o valor do serviço é combinado entre cliente e profissional. Publicar um pedido é gratuito para o cliente.</p>'+
        '<p>Você acompanha seu pedido em <strong>Meus pedidos</strong>. Profissionais podem acessar cadastro, plano e carteira pela <strong>Área de profissionais</strong>.</p>';
      pricing.insertAdjacentElement('afterend',info);
      pricing.setAttribute('aria-controls','qf-precos-duvidas');
      pricing.setAttribute('aria-expanded','true');
    }else{
      info.hidden=!info.hidden;
      pricing.setAttribute('aria-expanded',String(!info.hidden));
    }
  },true);

  const path=(g.location.hash||'#/').slice(1);
  const wantOrder=/[?&]pedido=1(&|$)/.test(g.location.search||'');
  if(inlinePath(path)){openPath(path);if(path==='/auth/cliente/cadastro'||path.startsWith('/cliente/novo-pedido'))[150,500,1200].forEach(ms=>g.setTimeout(()=>{const form=host();if(!form||g.scrollY>form.getBoundingClientRect().top+g.scrollY+40)return;reveal();},ms));}else if(g.QFAtendimento?.hasGoogleDraft?.())bindHome();else if(path==='/'&&!g.document.getElementById('app-shell')?.hasAttribute('data-qf-prerender'))bindHome();
  if(wantOrder){
   try{const u=new URL(g.location.href);u.searchParams.delete('pedido');g.history.replaceState(null,'',u.pathname+(u.search||'')+'#/');}catch(_){}
   let tries=0;const t=g.setInterval(()=>{tries++;
    if(host()){
     g.clearInterval(t);
     if(!['form','chat','token','login'].includes(state.mode)){state.pending=null;try{intro();}catch(_){}}
     reveal();[200,600,1400].forEach(ms=>g.setTimeout(reveal,ms));
    }else if(tries>100)g.clearInterval(t);
   },100);
  }
  return true;
 }
 g.QFPedidoHome={published,openPath,start:()=>intro(),classify,isInlinePath:inlinePath,isBusy:()=>!!slot?.isConnected&&['form','chat','token','login'].includes(state.mode),installed:false};
 if(!install()){const timer=g.setInterval(()=>{if(install())g.clearInterval(timer);},40);}
})(window);
