/* Atendimento simplificado em quatro etapas, sem custo de API de IA. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QFAtendimento = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  // Respostas pessoais ficam somente na memória privada deste módulo, nunca em window ou storage.
  let inMemoryDraft=null;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  // Aceita celular nacional com ou sem +55. A validação e o cadastro usam o mesmo formato.
  const normalizeClientPhone = value => String(value == null ? '' : value).replace(/\D/g, '').replace(/^55(?=\d{11}$)/, '');
  const isMobile=()=>/Android|iPhone|iPad|iPod/i.test(root.navigator?.userAgent||'');
  // Safari do iPhone/iPad publica diretamente; instalação obrigatória permanece no Android.
  const isIos=()=>/iPhone|iPad|iPod/i.test(root.navigator?.userAgent||'')||(root.navigator?.platform==='MacIntel'&&root.navigator?.maxTouchPoints>1);
  // Clientes publicam e acompanham na própria index; instalação é opcional.
  const requiresInstalledApp=()=>false;
  const inApp=()=>!!((typeof root.QFApp?.isNativeApp==='function'&&root.QFApp.isNativeApp())||(typeof root.Capacitor?.isNativePlatform==='function'&&root.Capacitor.isNativePlatform())||root.matchMedia?.('(display-mode: standalone)').matches||root.navigator?.standalone||/^android-app:\/\/br\.app\.quemfaz/.test(root.document?.referrer||''));
  const installText=()=>/Android/i.test(root.navigator?.userAgent||'')?'<a href="https://play.google.com/store/apps/details?id=br.app.quemfaz" target="_blank" rel="noopener" style="color:#1458cc;font-weight:700">Instalar Quem Faz pela Play Store</a>':'No iPhone, abra o menu Compartilhar do Safari e toque em Adicionar à Tela de Início.';
  const STORE_URL='https://play.google.com/store/apps/details?id=br.app.quemfaz';
  const options = (key, label, choices) => ({key, label, choices});
  function materialsApplicable(service) { return !/advog|aula|consultor|contador|contabil|tradutor|professor/.test(norm(service)); }
  function budgetChoices(service) {
    const large=/pint|pedreir|reforma|impermeab|telhad/.test(norm(service));
    const cleaning=/faxin|limpeza|higien|sofa|estof|colch|tapet|carpet/.test(norm(service));
    const limits=large ? [0,50000,150000,300000,1000000] : cleaning ? [0,15000,30000,60000,150000] : [0,20000,50000,100000,300000];
    const money=n=>'R$ '+(n/100).toLocaleString('pt-BR');
    return limits.slice(1).map((max,i)=>[limits[i]+':'+max,(i?money(limits[i])+' a ':'Até ')+money(max)])
      .concat([['avaliacao','Preciso de uma avaliação']]);
  }
  function budgetLabel(v,service) { return budgetChoices(service).find(c=>c[0]===v)?.[1] || v; }
  function tipoPorOrcamento(a) { return 'tradicional'; }
  function stages(a) {
    const groups=[['Serviço',['servico','aceite_app','detalhes','escopo']],['Local e prazo',a.__cepRequired?['cep','bairro','urgencia']:['cidade','uf','bairro','urgencia']],['Condições',['orcamento_estimado','materiais']],['Confirmar e publicar',['nome','contato','intencao','compromisso','max_orcamentos','autorizacao']]];
    // Bairro já identificado pelo CEP (campo travado e mostrado na etapa do CEP) não é perguntado de novo.
    const bairroPeloCep=!!(a.__cepRequired&&a.__cepValidado&&String(a.__bairroCep||'').trim().length>=2&&a.bairro===a.__bairroCep);
    return groups.map(([title,keys])=>({title,questions:keys.filter(key=>!(key==='bairro'&&bairroPeloCep)).flatMap(key=>questions(a).filter(q=>q.key===key && !(key==='servico'&&a.__servicePrefilled) && !(a.__problem&&['detalhes','escopo'].includes(key))))}));
  }
  function questions(a) {
    const service = norm(a.servico);
    // Cada profissão tem perguntas e quantidades compatíveis com o serviço.
    let detailChoices=[['visita','Avaliar no local'],['instalacao','Instalar'],['conserto','Consertar'],['manutencao','Fazer manutenção'],['outro','Outro serviço']];
    let scopeChoices=[['um','Um item ou local'],['alguns','Alguns itens ou locais'],['varios','Vários itens ou locais'],['avaliar','Preciso de avaliação']];
    let detailLabel='O que você precisa fazer?',scopeLabel='Qual o tamanho do serviço?';
    const categories=[
      [/diarist|faxin|empregad|domestic|limpeza residencial|limpeza comercial|pos.obra|p[oó]s.obra/,[['comum','Faxina comum'],['pesada','Faxina pesada'],['pos_obra','Limpeza pós-obra'],['mudanca','Limpeza de mudança'],['outro','Outro tipo de faxina']],[['ate2','Até 2 cômodos'],['3a4','3 a 4 cômodos'],['5mais','5 ou mais cômodos'],['avaliar','Preciso de avaliação']],'Qual tipo de faxina você precisa?','Quantos cômodos precisam de limpeza?'],
      [/sofa|estof|colch|tapet|carpet|cortina|persiana|higien|lavagem/,[['sofa','Sofá ou poltrona'],['colchao','Colchão'],['tapete','Tapete ou carpete'],['cortina','Cortina ou persiana'],['automotivo','Estofado automotivo'],['outro','Outro item']],[['um','1 item'],['dois','2 itens'],['tresmais','3 ou mais itens'],['avaliar','Preciso de avaliação']],'O que precisa de higienização?','Quantos itens precisam de limpeza?'],
      [/pint/,[['paredes','Pintar paredes'],['casa','Pintar casa ou apartamento'],['portao','Pintar portão ou grades'],['retoque','Fazer retoques'],['outro','Outro serviço']],[['pequena','Área pequena'],['media','Área média'],['grande','Área grande'],['avaliar','Preciso de avaliação']],'O que precisa pintar?','Qual o tamanho da área?'],
      [/eletric|chuveiro|tomada|disjuntor/,[['tomada','Tomadas ou interruptores'],['chuveiro','Chuveiro elétrico'],['disjuntor','Disjuntor ou quadro'],['fiacao','Fiação ou instalação'],['outro','Outro serviço elétrico']],null,'Qual serviço elétrico você precisa?'],
      [/encan|hidraul|vazamento|desentup/,[['vazamento','Consertar vazamento'],['torneira','Torneira ou registro'],['descarga','Descarga ou vaso sanitário'],['tubulacao','Tubulação ou encanamento'],['entupimento','Desentupimento'],['outro','Outro serviço hidráulico']],null,'Qual problema hidráulico precisa resolver?'],
      [/mont|movel|moveis|marcen/,[['montagem','Montar móveis'],['desmontagem','Desmontar móveis'],['reparo','Consertar móveis'],['ajuste','Ajustar portas ou gavetas'],['outro','Outro serviço']],[['um','1 móvel'],['dois','2 móveis'],['tresmais','3 ou mais móveis'],['avaliar','Preciso de avaliação']],'O que precisa fazer com os móveis?','Quantos móveis?'],
      [/geladeira|freezer|refrigerador|frigobar|eletrodomest|maquina de lavar|lavadora|secadora|fogao|micro.ondas/,[['geladeira','Geladeira ou refrigerador'],['freezer','Freezer ou frigobar'],['lavadora','Máquina de lavar ou secadora'],['fogao','Fogão ou forno'],['microondas','Micro-ondas'],['outro','Outro eletrodoméstico']],[['um','1 aparelho'],['dois','2 aparelhos'],['varios','3 ou mais aparelhos'],['avaliar','Preciso de avaliação']],'Qual eletrodoméstico precisa de atendimento?','Quantos aparelhos precisam de atendimento?'],
      [/informat|computador|notebook|celular|impressora|rede wi.fi|software/,[['computador','Computador ou notebook'],['impressora','Impressora'],['rede','Internet ou rede Wi-Fi'],['software','Programa ou sistema'],['outro','Outro equipamento']],[['um','1 equipamento'],['dois','2 equipamentos'],['varios','3 ou mais equipamentos'],['avaliar','Preciso de avaliação']],'Qual equipamento ou sistema precisa de atendimento?','Quantos equipamentos?'],
      [/chaveir|fechadura|portao automatic/,[['porta','Abrir porta'],['fechadura','Trocar ou reparar fechadura'],['chave','Fazer ou copiar chave'],['portao','Consertar portão'],['outro','Outro serviço']],null,'Qual serviço de chaveiro você precisa?'],
      [/ar.cond|refrigera|climatiz/,[['instalacao','Instalar ar-condicionado'],['limpeza','Limpar ou higienizar'],['conserto','Consertar defeito'],['carga','Verificar refrigeração'],['outro','Outro serviço']],[['um','1 aparelho'],['dois','2 aparelhos'],['varios','3 ou mais aparelhos'],['avaliar','Preciso de avaliação']],'Qual serviço de ar-condicionado?','Quantos aparelhos?'],
      [/pedreir|reforma|alvenar|azulej|piso|telhad|impermeab/,[['reparo','Pequeno reparo'],['piso','Assentar piso ou revestimento'],['parede','Construir ou reformar parede'],['telhado','Telhado ou infiltração'],['outro','Outro serviço de obra']],[['pequena','Área pequena'],['media','Área média'],['grande','Área grande'],['avaliar','Preciso de avaliação']],'Qual serviço de obra você precisa?','Qual o tamanho da área?'],
      [/jardin|paisag|poda/,[['grama','Cortar grama'],['poda','Podar plantas ou árvores'],['limpeza','Limpar jardim'],['plantio','Plantar ou cuidar de plantas'],['outro','Outro serviço']],[['pequena','Jardim pequeno'],['media','Jardim médio'],['grande','Jardim grande'],['avaliar','Preciso de avaliação']],'O que precisa fazer no jardim?','Qual o tamanho do jardim?'],
      [/dedetiz|praga|cupim/,[['barata','Baratas ou formigas'],['rato','Ratos'],['cupim','Cupins'],['mosquito','Mosquitos'],['outro','Outras pragas']],[['um','Um cômodo'],['alguns','Alguns cômodos'],['varios','Imóvel inteiro'],['avaliar','Preciso de avaliação']],'Qual praga precisa controlar?','Qual área precisa de tratamento?'],
      [/frete|mudanc|carreto|transporte/,[['movel','Transportar móveis'],['eletro','Transportar eletrodomésticos'],['mudanca','Mudança residencial'],['carga','Transportar mercadorias'],['outro','Outro transporte']],[['pequena','Poucos itens'],['media','Uma carga média'],['grande','Mudança completa'],['avaliar','Preciso de avaliação']],'O que precisa transportar?','Qual o volume aproximado?']
    ];
    const match=categories.find(c=>c[0].test(service));
    if(match){detailChoices=match[1];if(match[2])scopeChoices=match[2];detailLabel=match[3];if(match[4])scopeLabel=match[4];}
    const list = [
      {key:'servico',label:'Qual serviço você precisa?',catalog:true},
      options('detalhes',detailLabel,detailChoices),
      options('escopo',scopeLabel,scopeChoices),
      ...(a.__cepRequired?[{key:'cep',label:'Qual o CEP do local do serviço?',type:'text',autocomplete:'postal-code'}]:[]),
      {key:'cidade',label:'Em qual cidade será o serviço?'},
      options('uf','Qual é o estado (UF)?','AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').map(x=>[x,x])),
      {key:'bairro',label:'Em qual bairro? O endereço exato será combinado após o desbloqueio.'},
      options('urgencia','Quando quer resolver?',[['urgente','O quanto antes'],['normal','Esta semana'],['mes','Este mês'],['sem_data','Sem data']]),
      options('orcamento_estimado','Qual é sua estimativa de orçamento?',[['ate_100','Até R$ 100'],['100_500','R$ 100 a R$ 500'],['500_1000','R$ 500 a R$ 1.000'],['acima_1000','Acima de R$ 1.000'],['avaliacao','Ainda não sei, preciso de avaliação']]),
      options('materiais','Quem fornece os materiais ou ferramentas?',[['profissional','O profissional leva tudo'],['cliente','Eu forneço'],['combinar','Vamos combinar'],['nao_aplica','Não se aplica']]),
      {key:'nome',label:'Seu nome',autocomplete:'name'},
      {key:'contato',label:'Celular com DDD',type:'tel',autocomplete:'tel'},
      {key:'aceite_app',label:requiresInstalledApp()?'Para receber contato dos profissionais, é necessário instalar e usar o aplicativo Quem Faz.':'Você pode publicar e acompanhar seu pedido pelo navegador, sem instalar aplicativo.',consent:true},
      options('max_orcamentos','Quantos orçamentos deseja receber?',[['1','1 orçamento'],['2','2 orçamentos'],['3','3 orçamentos'],['4','4 orçamentos']]),
      options('intencao','Em que pé está?',[['contratar','Quero contratar','É só combinar com o profissional'],['comparar','Quero comparar preços','Vou escolher entre 2 ou 3'],['valor','Só quero saber o valor','Ainda não decidi fazer']]),
      {key:'compromisso',label:'Compromisso com o profissional',consent:true,consentText:'Vou responder os profissionais que me chamarem no WhatsApp.'},
      options('autorizacao',requiresInstalledApp()?'Você autoriza o contato dos profissionais dentro do aplicativo Quem Faz?':'Você autoriza o contato dos profissionais pelo Quem Faz no navegador?',[['sim','Sim, autorizo'],['nao','Não autorizo']])
    ];
    return list.filter(q=>(q.key!=='aceite_app'||requiresInstalledApp()) && (q.key!=='materiais'||materialsApplicable(a.servico)) && (q.key!=='data'||a.urgencia==='normal'));
  }
  function budget(v) {
    if (['a combinar','avaliacao','preciso de uma avaliacao'].includes(norm(v))) return null;
    if (/^\d+:\d+$/.test(String(v))) { const [min,max]=String(v).split(':').map(Number); return min>=0 && max>min && max<=50000000 ? max : NaN; }
    const s=String(v || '').replace(/^R\$\s*/i,'').trim();
    if (!/^\d+(?:\.\d{3})*(?:,\d{1,2})?$/.test(s)) return NaN;
    const n=Math.round(Number(s.replace(/\./g,'').replace(',','.'))*100);
    return n>=100 && n<=50000000 ? n : NaN;
  }
  function today() { return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()); }
  function validate(q,v,a) {
    v=String(v || '').trim();
    if (q.key==='compromisso') return v==='sim'?'':'Marque que vai responder os profissionais no WhatsApp para continuar.';
    if (q.key==='aceite_app') return v==='sim'?'':(requiresInstalledApp()?'Marque a concordância para instalar e utilizar o aplicativo Quem Faz.':'Marque a concordância para continuar pelo navegador.');
    if (!v || v.length>2000) return 'Responda esta pergunta para continuar (até 2.000 caracteres).';
    if (q.key==='cep') {
      const d=v.replace(/\D/g,'');
      if(!/^\d{8}$/.test(d))return 'Informe um CEP com 8 números.';
      if(a.__cepValidado!==d||!a.cidade||!a.uf)return 'Confirme seu CEP para validar cidade e estado.';
    }
    if (q.key==='bairro'&&a.__bairroCep&&norm(a.__bairroCep)!==norm(v))return 'Este CEP corresponde a '+a.__bairroCep+'. Para outro bairro, informe o CEP correto.';
    if (q.key==='uf' && !'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').includes(v.toUpperCase())) return 'Informe a sigla do estado, por exemplo SP.';
    if (q.choices && !q.choices.some(c=>c[0]===v)) return 'Escolha uma das opções.';
    if (v.length<(q.min||1)) return 'Descreva um pouco melhor para continuar.';
    if (q.key==='contato' && (!/^[1-9]{2}9\d{8}$/.test(normalizeClientPhone(v)) || (root.QFUI?.validPhone && !root.QFUI.validPhone(normalizeClientPhone(v))))) return 'Confira o celular com DDD.';
    if (q.budget && Number.isNaN(budget(v))) return 'Informe um valor válido, como 300 ou 1.500,00, ou “a combinar”.';
    if (q.key==='data' && ['hoje','urgente'].includes(a.urgencia) && v!==today()) return 'Para este prazo, selecione a data de hoje ou altere o prazo.';
    if (q.key==='data' && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))) return 'Escolha hoje ou uma data futura.';
    if (q.key==='autorizacao' && v==='nao') return 'Sem autorização não podemos publicar nem compartilhar o pedido. Você pode voltar ou encerrar.';
    return '';
  }
  async function consultarCep(value){
    const cep=String(value||'').replace(/\D/g,'');
    if(!/^\d{8}$/.test(cep))throw Error('Informe um CEP com 8 números.');
    if(typeof root.fetch!=='function')throw Error('Não conseguimos consultar o CEP agora. Tente novamente.');
    let data=null;
    try{
      const response=await root.fetch('https://viacep.com.br/ws/'+cep+'/json/');
      if(response.ok)data=await response.json();
      else if(response.status===400||response.status===404)throw Error('CEP não encontrado. Confira os 8 números.');
    }catch(e){if(e.message==='CEP não encontrado. Confira os 8 números.')throw e;}
    // Provedor alternativo apenas quando a consulta principal está indisponível.
    if(!data){
      try{
        const response=await root.fetch('https://brasilapi.com.br/api/cep/v1/'+cep);
        if(response.ok){
          const fallback=await response.json();
          data={localidade:fallback.city,uf:fallback.state,bairro:fallback.neighborhood,logradouro:fallback.street};
        }else if(response.status===404)throw Error('CEP não encontrado. Confira os 8 números.');
      }catch(e){if(e.message==='CEP não encontrado. Confira os 8 números.')throw e;}
    }
    if(!data)throw Error('Consulta de CEP indisponível. Verifique sua conexão e tente novamente.');
    if(data.erro===true||data.erro==='true')throw Error('CEP não encontrado. Confira os 8 números.');
    const cidade=String(data.localidade||'').trim(),uf=String(data.uf||'').trim().toUpperCase(),bairro=String(data.bairro||'').trim();
    if(!cidade||!/^([A-Z]{2})$/.test(uf))throw Error('Este CEP não retornou cidade e estado. Confira os dados.');
    const rua=String(data.logradouro||'').trim();
    return rua?{cep,cidade,uf,bairro,rua}:{cep,cidade,uf,bairro};
  }
  // Endereço mostrado ao próprio cliente para conferir o CEP. A rua não entra no pedido publicado.
  function enderecoCep(a){return [a.__ruaCep,a.bairro&&a.__bairroCep?a.__bairroCep:'',a.cidade+' / '+a.uf].filter(Boolean).join(' · ');}
  function validAll(a) { for (const q of questions(a)) {const e=validate(q,a[q.key],a);if(e) return e;} return ''; }
  function payload(a,id,categoria) {
    const error=validAll(a); if(error) throw Error(error);
    const labels=questions(a);
    const answerLabel=key=>{const q=labels.find(x=>x.key===key);return String((q?.choices||[]).find(c=>c[0]===a[key])?.[1]||a[key]||'').trim();};
    const detalhes=a.__problem?String(a.__problem)+' — '+answerLabel('detalhes'):answerLabel('detalhes');
    const escopo=answerLabel('escopo');
    if(detalhes.length<8||escopo.length<3)throw Error('Escolha o tipo e o tamanho do serviço antes de publicar.');
    return {versao:1,chave:id,categoria,servico:a.servico,detalhes,escopo,cidade:a.cidade,uf:a.uf,bairro:a.bairro,urgencia:a.urgencia==='urgente'?'urgente':'normal',prazo:a.urgencia==='urgente'?'urgente':'normal',orcamento_faixa:'a combinar',orcamento_centavos:null,estimativa_orcamento_cliente:answerLabel('orcamento_estimado'),materiais:materialsApplicable(a.servico)?a.materiais:'nao_aplica',data:null,disponibilidade:['A combinar diretamente entre cliente e profissional','Quer resolver: '+answerLabel('urgencia'),'Em que pé está: '+answerLabel('intencao'),a.compromisso==='sim'?'Cliente confirmou que vai responder no WhatsApp':''].filter(Boolean).join(' · '),nome:a.nome,contato:a.contato.replace(/\D/g,''),canal_contato:'chat',aceite_app:requiresInstalledApp()?a.aceite_app:'sim',intencao:a.intencao==='contratar'?'contratar':'pesquisando',autorizacao:a.autorizacao,visita_presencial:a.visita_presencial||'nao',tipo:tipoPorOrcamento(a)};
  }
  function html() {
    return '<div class="view" data-qf-atendimento-layout><header class="qf-at-topo"><img src="/assets/qf-logo-branco-20261014.webp" alt="QuemFaz Serviços" width="600" height="200"></header><section class="card stack" style="max-width:620px;margin:0 auto;width:100%" data-qf-atendimento><h1 class="h2">Pedir serviço</h1><p>É grátis e rapidinho.</p><div data-at-question></div><p class="text--sm text--secondary">Seus dados ficam protegidos. Você decide se contrata.</p></section></div>';
  }
  function category(service) {
    const DB=root.DB, found=DB.categories().find(c=>c.id!=='cat_outros' && norm(c.nome)===norm(service));
    if (found) return found;
    let hash=2166136261; const key=norm(service);
    for(let i=0;i<key.length;i++){hash^=key.charCodeAt(i);hash=Math.imul(hash,16777619);}
    const cat={id:'cat_custom_'+key.replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,38)+'_'+(hash>>>0).toString(36),nome:service,icon:'briefcase',custom:true,leadTier:'padrao'};
    DB.state.categories.push(cat); DB.persist(); return cat;
  }

  // O rascunho do redirecionamento Google é cifrado (AES-GCM) e tem validade curta.
  // A chave não exportável fica no IndexedDB; respostas nunca vão em texto puro ao storage.
  const OAUTH_DRAFT='qf_google_draft_v1';
  function hasActiveDraft(){return !!inMemoryDraft?.answers?.servico;}
  function googleDraftStored(){
    // OAuth pode voltar em outra aba: manter apenas dados CIFRADOS em ambos os armazenamentos.
    try{const value=root.sessionStorage.getItem(OAUTH_DRAFT);if(value)return value;}catch(_){}
    try{return root.localStorage?.getItem(OAUTH_DRAFT)||null;}catch(_){return null;}
  }
  function hasGoogleDraft(){return !!googleDraftStored();}
  async function googleDraftKey(action,key){
    if(!root.indexedDB)throw Error('Seu navegador não permite proteger o pedido para entrar pelo Google. Use telefone e senha.');
    const db=await new Promise((resolve,reject)=>{
      const req=root.indexedDB.open('qf_google_draft_keys',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('keys');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error||Error('Armazenamento seguro indisponível.'));
    });
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('keys',action==='read'?'readonly':'readwrite');
      const store=tx.objectStore('keys');
      const req=action==='write'?store.put(key,'oauth'):action==='delete'?store.delete('oauth'):store.get('oauth');
      let value=null;
      req.onsuccess=()=>{value=req.result;};
      tx.oncomplete=()=>resolve(value);
      tx.onerror=()=>reject(tx.error||Error('Não foi possível proteger o rascunho.'));
      tx.onabort=()=>reject(tx.error||Error('O armazenamento seguro foi interrompido.'));
    });}finally{db.close();}
  }
  async function clearGoogleDraft(){
    try{root.sessionStorage.removeItem(OAUTH_DRAFT);}catch(_){}
    try{root.localStorage?.removeItem(OAUTH_DRAFT);}catch(_){}
    try{await googleDraftKey('delete');}catch(_){}
  }
  async function saveDraftForGoogle(){
    const d=inMemoryDraft;
    if(!d?.answers?.servico||!root.crypto?.subtle||!root.crypto?.getRandomValues)throw Error('Não foi possível preservar seu pedido. Use telefone e senha para continuar.');
    const key=await root.crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const iv=root.crypto.getRandomValues(new Uint8Array(12));
    const data=new TextEncoder().encode(JSON.stringify({answers:d.answers,step:d.step,questionIndex:d.questionIndex,categoryId:d.categoryId,oauth:true}));
    const cipher=await root.crypto.subtle.encrypt({name:'AES-GCM',iv},key,data);
    try{
      await googleDraftKey('write',key);
      const encrypted=JSON.stringify({v:1,expires:Date.now()+30*60*1000,iv:Array.from(iv),data:Array.from(new Uint8Array(cipher))});
      let saved=false;
      try{root.sessionStorage.setItem(OAUTH_DRAFT,encrypted);saved=true;}catch(_){}
      try{root.localStorage?.setItem(OAUTH_DRAFT,encrypted);saved=true;}catch(_){}
      if(!saved)throw Error('Armazenamento do pedido indisponível.');
    }catch(e){await clearGoogleDraft();throw Error('Não foi possível guardar o pedido com segurança. Use telefone e senha.');}
  }
  async function restoreGoogleDraft(){
    const stored=googleDraftStored();
    if(!stored)return null;
    try{
      const p=JSON.parse(stored);
      if(p.v!==1||!Number.isFinite(p.expires)||Date.now()>p.expires||!Array.isArray(p.iv)||p.iv.length!==12||!Array.isArray(p.data)||p.data.length>100000)throw Error('Rascunho inválido ou expirado.');
      const key=await googleDraftKey('read');
      if(!key)throw Error('Chave do rascunho indisponível.');
      const raw=await root.crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(p.iv)},key,new Uint8Array(p.data));
      const d=JSON.parse(new TextDecoder().decode(raw));
      if(!d?.answers||typeof d.answers!=='object'||typeof d.answers.servico!=='string'||!Number.isInteger(d.step)||d.step<0||d.step>3||!Number.isInteger(d.questionIndex)||d.questionIndex<0||d.questionIndex>25)throw Error('Rascunho inválido.');
      return d;
    }catch(_){await clearGoogleDraft();return null;}
    // O chamador só apaga o rascunho depois de confirmar que o formulário permanece montado.
  }
  async function mount(content,params,user) {
    const box=content.querySelector('[data-qf-atendimento]'); if(!box || box.dataset.mounted) return;
    box.dataset.mounted='1';
    const area=box.querySelector('[data-at-question]');
    // PII stays in memory. Persist only the random idempotency key, never answers.
    let id; try{id=root.sessionStorage.getItem('qf_atendimento_key');}catch(_){}
    if(!id) {id=root.crypto.randomUUID?root.crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(Number(c)^root.crypto.getRandomValues(new Uint8Array(1))[0]&15>>Number(c)/4).toString(16));try{root.sessionStorage.setItem('qf_atendimento_key',id);}catch(_){}}
    let categoryId=params.catId;
    if(!categoryId){try{categoryId=root.sessionStorage.getItem('qf_pending_category');}catch(_){}}
    const restored=!inMemoryDraft&&hasGoogleDraft()?await restoreGoogleDraft():null;
    if(!box.isConnected)return; // Outro render não pode descartar o único rascunho salvo.
    if(restored)await clearGoogleDraft();
    if(!box.isConnected)return;
    const oldDraft=inMemoryDraft||restored;
    const fromGoogle=!!restored?.oauth;
    const homeService=params.service||(root.QFHomeDraft&&root.QFHomeDraft.service);
    const reuse=!!(oldDraft&&oldDraft.answers&&(!categoryId||oldDraft.categoryId===categoryId)&&(fromGoogle||!homeService||norm(oldDraft.answers.servico)===norm(homeService))&&(fromGoogle||!params.problem||norm(oldDraft.answers.__problem)===norm(params.problem)));
    const a=reuse?oldDraft.answers:{}, cat=categoryId && root.DB.categoryById(categoryId);
    a.__cepRequired=true; // CEP consultado para todos os novos pedidos, sem solicitar rua ou número.
    if(cat&&!fromGoogle) {a.servico=cat.nome;a.__servicePrefilled=true;}
    else if(homeService&&!fromGoogle) {a.servico=String(homeService).trim().slice(0,120);a.__servicePrefilled=true;}
    function setProblem(problem){
      a.__problem=String(problem).trim().slice(0,1500);
      // A descrição original é a fonte do pedido; metadados exigidos pelo servidor
      // são preenchidos sem obrigar o cliente a repetir o tipo ou tamanho.
      const qs=questions(a),detail=qs.find(q=>q.key==='detalhes'),scope=qs.find(q=>q.key==='escopo');
      const words=norm(a.__problem).split(/[^a-z0-9]+/).filter(w=>w.length>=4&&!['preciso','servico','fazer','quero','minha','tenho','para','sobre','algum','alguma'].includes(w));
      if(!a.detalhes&&detail){
        const matched=detail.choices.find(([,label])=>words.some(w=>norm(label).split(/[^a-z0-9]+/).includes(w)));
        a.detalhes=matched?.[0]||detail.choices.find(([id])=>id==='outro')?.[0]||detail.choices[0]?.[0];
      }
      if(!a.escopo&&scope)a.escopo=scope.choices.find(([id])=>id==='avaliar')?.[0]||scope.choices[0]?.[0];
    }
    if(params.problem&&!fromGoogle)setProblem(params.problem);
    if(params.estimate&&!fromGoogle){
      const {location,urgency}=params.estimate;
      if(location){
        a.cep=location.cep;
        a.__cepValidado=location.cep;
        a.cidade=location.cidade;
        a.uf=location.uf;
        a.__bairroCep=location.bairro;
        a.bairro=location.bairro||'';
      }
      if(urgency)a.urgencia=urgency==='hoje'?'urgente':urgency;
    }
    if(user&&!fromGoogle){a.nome=user.nome||'';a.contato=user.telefone||'';} // OAuth: nunca sobrescrever o telefone salvo no pedido.
    let step=reuse?oldDraft.step:0,questionIndex=reuse?oldDraft.questionIndex:0,busy=false,redirecting=false,currentUser=user;
    if(step>1&&!a.__cepValidado){step=1;questionIndex=0;} // Rascunho anterior sem CEP deve validar local antes de publicar.
    const track=(event,error,once)=>{try{root.QFClientAcquisition?.track(event,{category:category(a.servico)?.id,error_code:error},once);}catch(_){}};
    track('form_view',null,true);
    const field=q=>{
      const value=a[q.key]||'', id='at-'+q.key;
      const disabled=(q.key==='contato'&&user?.telefone)||(q.key==='bairro'&&!!a.__bairroCep) ? ' readonly' : '';
      const input=q.consent
        ? '<label class="card" style="display:flex;align-items:flex-start;gap:12px;padding:16px;cursor:pointer;border:1.5px solid #1769d5;border-radius:14px"><input id="'+id+'" type="checkbox" value="sim" '+(value==='sim'?'checked ':'')+'style="width:22px;height:22px;min-width:22px;margin:2px 0 0;accent-color:#1769d5"><span>'+(q.consentText?esc(q.consentText):requiresInstalledApp()?'Li e concordo. Entendo que preciso instalar e abrir o <strong>Quem Faz</strong> para conversar com profissionais e acompanhar meu pedido.':'Li e concordo em receber contatos dos profissionais e acompanhar meu pedido pelo <strong>Quem Faz</strong> neste navegador.')+'</span></label>'
        : q.key==='uf' ? '<select class="input" id="'+id+'" required><option value="">Selecione o estado</option>'+('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')).map(uf=>'<option value="'+uf+'"'+(uf===value?' selected':'')+'>'+uf+'</option>').join('')+'</select>' : q.choices ? '<div class="stack--sm" role="radiogroup" aria-label="'+esc(q.label)+'">'+q.choices.map(c=>'<label class="card" style="display:flex;align-items:center;gap:12px;padding:14px;cursor:pointer;border:1px solid var(--border,#d9e2ef);border-radius:12px"><input type="radio" name="'+id+'" value="'+esc(c[0])+'"'+(c[0]===value?' checked':'')+' required style="width:20px;height:20px;accent-color:#1769d5"><span>'+esc(c[1])+(c[2]?'<small style="display:block;color:#475569">'+esc(c[2])+'</small>':'')+'</span></label>').join('')+'</div>' : q.multiline ? '<textarea class="input" id="'+id+'" maxlength="2000" rows="2" required>'+esc(value)+'</textarea>' : '<input class="input" id="'+id+'" type="'+(q.type||'text')+'" maxlength="2000" autocomplete="'+(q.autocomplete||'off')+'" '+(q.catalog?'list="at-services"':'')+' value="'+esc(value)+'"'+disabled+' required>'+(q.catalog?'<datalist id="at-services">'+root.DB.categories().filter(c=>c.id!=='cat_outros').map(c=>'<option value="'+esc(c.nome)+'"></option>').join('')+'</datalist>':'');
      return '<div class="stack--sm" style="min-width:0"><label class="text--strong" for="'+id+'">'+esc(q.label)+'</label>'+input+(q.key==='cep'?'<p class="text--sm" style="color:#475569;margin:0">Consultamos o CEP para confirmar cidade e estado. O número da residência não é solicitado nem divulgado.</p><div data-cep-endereco role="status" aria-live="polite" style="'+(a.__cepValidado?'':'display:none;')+'padding:12px 14px;border-radius:12px;background:#eef5ff;border:1.5px solid #bed3f5;color:#07162F;font-weight:700;line-height:1.45">'+(a.__cepValidado?'📍 '+esc(enderecoCep(a)):'')+'</div>':q.key==='bairro'&&a.__cepValidado?'<p class="text--sm" style="color:#475569;margin:0">Local confirmado: '+esc(a.cidade)+' / '+esc(a.uf)+(a.__bairroCep?' · bairro identificado pelo CEP':' · informe seu bairro')+'</p>':'')+'<p class="text--sm" role="alert" data-error="'+q.key+'"></p></div>';
    };
    const read=()=>{for(const q of stages(a)[step].questions){const el=q.key==='uf'?area.querySelector('#at-'+q.key):(q.choices?area.querySelector('input[name="at-'+q.key+'"]:checked'):area.querySelector('#at-'+q.key));if(el)a[q.key]=q.consent?(el.checked?'sim':'nao'):(q.key==='uf'?el.value.trim().toUpperCase():el.value.trim());}
      // Orçamento presencial é uma opção extra dentro da pergunta de materiais:
      // não aumenta as perguntas obrigatórias nem atrapalha a publicação gratuita.
      const visita=area.querySelector('[data-qf-visita-value]');
      if(visita)a.visita_presencial=visita.value==='sim'?'sim':'nao';
    };
    // Entrada dedicada às landing pages; reutiliza a mesma publicação, sessão e idempotência.
    const drawCompact=()=>{
      a.tipo=tipoPorOrcamento(a);
      inMemoryDraft={answers:a,step,questionIndex,categoryId};
      const select=(key,label,choices,value)=>'<label class="landing-field"><span>'+esc(label)+'</span><select class="input" id="at-'+key+'" required>'+choices.map(([v,t])=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
      const input=(key,label,type,placeholder,extra='')=>'<label class="landing-field"><span>'+esc(label)+'</span><input class="input" id="at-'+key+'" type="'+type+'" value="'+esc(a[key]||'')+'" placeholder="'+esc(placeholder)+'" '+extra+' required></label>';
      area.innerHTML='<form class="landing-request" novalidate><div class="landing-service">✓ '+esc(a.servico)+' selecionado</div><label class="landing-field"><span>O que precisa fazer?</span><textarea class="input" id="at-problem" rows="3" minlength="8" maxlength="1500" placeholder="'+esc(params.placeholder||'Descreva o serviço e o que precisa ser feito')+'" required>'+esc(a.__problem||'')+'</textarea></label><div class="landing-location">'+input('cep','CEP do serviço','text','00000-000','inputmode="numeric" autocomplete="postal-code" maxlength="9"')+input('cidade','Cidade / UF','text','Preenchida pelo CEP','readonly autocomplete="address-level2"')+'</div><p class="landing-hint" data-landing-location role="status">Informe o CEP para confirmar a cidade. Não pedimos rua nem número.</p>'+input('bairro','Bairro','text','Bairro do serviço','autocomplete="address-level3"')+select('urgencia','Para quando?',[['','Selecione o prazo'],['urgente','O quanto antes'],['normal','Esta semana'],['mes','Este mês'],['sem_data','Sem data']],a.urgencia||'')+'<div class="landing-location">'+input('nome','Seu nome','text','Como podemos te chamar?','autocomplete="name" maxlength="120"')+input('contato','Celular com WhatsApp','tel','(11) 99999-9999','autocomplete="tel" maxlength="20"')+'</div><details class="landing-options"><summary>Preferências do pedido</summary>'+(materialsApplicable(a.servico)?select('materiais','Materiais e ferramentas',questions(a).find(q=>q.key==='materiais').choices,a.materiais||'combinar'):'')+select('max_orcamentos','Quantos orçamentos deseja receber?',questions(a).find(q=>q.key==='max_orcamentos').choices,a.max_orcamentos||'4')+select('intencao','Em que pé está?',questions(a).find(q=>q.key==='intencao').choices.map(c=>[c[0],c[1]]),a.intencao||'contratar')+'</details><label class="landing-consent" style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="at-compromisso" value="sim"'+(a.compromisso==='sim'?' checked':'')+' style="width:20px;height:20px;min-width:20px;accent-color:#1769d5"><span>Vou responder os profissionais que me chamarem no WhatsApp.</span></label><p class="landing-consent">Ao publicar, você autoriza o contato de até <span data-landing-max>'+esc(a.max_orcamentos||'4')+'</span> profissionais pelo Quem Faz. <a href="/privacidade/" target="_blank" rel="noopener">Privacidade</a></p><p role="alert" aria-live="assertive" data-at-error></p><button class="btn btn--primary landing-submit" type="submit" data-at-publish>Publicar pedido grátis <span aria-hidden="true">→</span></button><p class="landing-protection">Seu número não fica exposto publicamente.</p></form>';
      area.querySelector('#at-urgencia').closest('label').insertAdjacentHTML('afterend',select('orcamento_estimado','Qual é sua estimativa de orçamento?',[['','Selecione uma faixa'],...questions(a).find(q=>q.key==='orcamento_estimado').choices],a.orcamento_estimado||''));
      const form=area.querySelector('form'),cep=area.querySelector('#at-cep'),status=area.querySelector('[data-landing-location]');
      const cityField=area.querySelector('#at-cidade');
      if(params.cityHint&&!a.__cepValidado){
        cityField.value=params.cityHint;
        status.textContent='Cidade sugerida pela página. Informe o CEP do serviço para confirmar ou alterar a cidade.';
      }
      const readCompact=()=>{
        for(const key of ['cep','bairro','urgencia','orcamento_estimado','nome','contato','materiais','max_orcamentos','intencao']){const el=area.querySelector('#at-'+key);if(el)a[key]=el.value.trim();}
        a.compromisso=area.querySelector('#at-compromisso')?.checked?'sim':'nao';
        a.__problem=area.querySelector('#at-problem').value.trim();
        a.aceite_app='sim';a.visita_presencial='nao';
      };
      let lookup=null;
      const locate=async()=>{
        const digits=cep.value.replace(/\D/g,'');
        if(a.__cepValidado===digits)return;
        if(lookup)return lookup;
        delete a.__cepValidado;delete a.__bairroCep;a.cidade='';a.uf='';
        cityField.value='';
        area.querySelector('#at-bairro').readOnly=false;
        status.textContent='Consultando CEP…';
        lookup=(async()=>{
          const loc=await consultarCep(digits);
          if(cep.value.replace(/\D/g,'')!==digits)throw Error('O CEP mudou. Confirme o novo CEP antes de publicar.');
          a.cep=loc.cep;a.__cepValidado=loc.cep;a.cidade=loc.cidade;a.uf=loc.uf;a.__bairroCep=loc.bairro;a.bairro=loc.bairro||a.bairro||'';a.__ruaCep=loc.rua||'';
          cityField.value=loc.cidade+' / '+loc.uf;
          area.querySelector('#at-bairro').value=a.bairro;
          area.querySelector('#at-bairro').readOnly=!!loc.bairro;
          status.textContent='Local confirmado: '+enderecoCep(a);
        })();
        try{await lookup;}catch(e){status.textContent=e.message;throw e;}finally{lookup=null;}
      };
      if(a.__cepValidado){cityField.value=a.cidade+' / '+a.uf;area.querySelector('#at-bairro').readOnly=!!a.__bairroCep;status.textContent='Local confirmado: '+enderecoCep(a);}
      cep.addEventListener('blur',()=>{if(cep.value.replace(/\D/g,'').length===8)locate().catch(()=>{});});
      form.addEventListener('input',()=>{readCompact();track('form_start',null,true);});
      area.querySelector('#at-max_orcamentos').addEventListener('change',e=>area.querySelector('[data-landing-max]').textContent=e.target.value);
      form.onsubmit=async e=>{
        e.preventDefault();if(busy)return;
        const error=area.querySelector('[data-at-error]'),button=area.querySelector('[data-at-publish]');error.textContent='';readCompact();
        if(a.__problem.length<8){track('validation_error','description');error.textContent='Descreva o serviço com pelo menos 8 caracteres.';area.querySelector('#at-problem').focus();return;}
        if(!/^[1-9]{2}9\d{8}$/.test(normalizeClientPhone(a.contato))){track('validation_error','contato');error.textContent='Confira o WhatsApp: informe DDD + 9 dígitos, como (11) 99999-9999.';area.querySelector('#at-contato').focus();return;}
        busy=true;button.disabled=true;button.textContent='Confirmando local…';
        try{await locate();readCompact();setProblem(a.__problem);a.autorizacao='sim';const invalid=questions(a).find(q=>validate(q,a[q.key],a));if(invalid){track('validation_error',invalid.key);error.textContent=invalid.label+': '+validate(invalid,a[invalid.key],a);area.querySelector('#at-'+invalid.key)?.focus();return;}}
        catch(err){track('validation_error','cep');error.textContent=err.message;cep.focus();return;}
        finally{busy=false;button.disabled=false;button.textContent='Publicar pedido grátis';}
        await publish();
      };
    };
    const draw=()=>{
      a.tipo=tipoPorOrcamento(a);delete a.qualificacao;
      if(a.urgencia==='hoje')a.urgencia='urgente';
      if(a.intencao==='pesquisando')a.intencao='comparar';
      // Serviço e descrição vindos da home/SEO podem deixar a etapa inicial vazia.
      while(step<3&&!stages(a)[step].questions.length){step++;questionIndex=0;}
      // Preserva o atendimento na memória caso banners ou dados públicos remontem a tela.
      inMemoryDraft={answers:a,step,questionIndex,categoryId};
      const stage=stages(a)[step];
      questionIndex=Math.min(questionIndex,stage.questions.length-1);
      const active=stage.questions[questionIndex];
      if(questionIndex===0)track(['form_view','step_location_view','step_options_view','step_contact_view'][step],null,true);
      area.innerHTML='<style>[data-qf-atendimento-layout]{min-height:auto!important;display:flex!important;flex-direction:column;justify-content:flex-start!important;padding:20px 12px 32px!important;box-sizing:border-box;width:100%;margin:0 auto!important}[data-qf-atendimento-layout] [data-qf-atendimento]{width:100%;flex-shrink:0}@media(max-height:650px){[data-qf-atendimento-layout]{min-height:auto;justify-content:flex-start}}[data-qf-atendimento]{border-radius:22px!important;box-shadow:0 10px 32px rgba(22,82,154,.09);border:1px solid #e5ecf6!important}[data-qf-atendimento] h1{color:#1769d5;font-weight:800}[data-qf-atendimento] progress{-webkit-appearance:none;appearance:none;border:0;border-radius:99px;height:8px;background:#e2e8f0;overflow:hidden;accent-color:#f47b20}[data-qf-atendimento] progress::-webkit-progress-bar{background:#e2e8f0;border-radius:99px}[data-qf-atendimento] progress::-webkit-progress-value{background:#f47b20;border-radius:99px}[data-qf-atendimento] progress::-moz-progress-bar{background:#f47b20;border-radius:99px}.qf-at-topo{position:fixed;top:0;left:0;right:0;z-index:5;height:56px;display:flex;align-items:center;padding:0 16px;background:#07162F;border-bottom:3px solid #f47b20}.qf-at-topo img{height:30px;width:auto}[data-qf-atendimento] label.card{background:#fff!important;border:1.5px solid #dce6f3!important;border-radius:14px!important;box-shadow:none!important}[data-qf-atendimento] label.card:has(input:checked){border-color:#f47b20!important;background:#fff6ed!important}[data-qf-atendimento] .btn--primary{background:#f47b20!important;border-color:#f47b20!important;color:#fff!important;border-radius:12px!important;min-height:48px}[data-qf-atendimento] .btn--outline{border-radius:12px!important;min-height:48px} [data-qf-atendimento] .qf-visita-opcoes{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;margin-top:8px} [data-qf-atendimento] .qf-visita-opt{appearance:none;display:flex;align-items:flex-start;gap:13px;width:100%;min-height:94px;padding:17px 16px;margin:0;border:2px solid #d6e0ec;border-radius:17px;background:#fff;color:#143657;text-align:left;font-family:inherit;cursor:pointer;box-sizing:border-box;white-space:normal;transition:background-color .15s,border-color .15s,box-shadow .15s} [data-qf-atendimento] .qf-visita-opt[aria-checked="true"]{border-color:#f47b20;background:#fff4e9;box-shadow:0 0 0 1px rgba(244,123,32,.08)} [data-qf-atendimento] .qf-visita-opt:focus-visible{outline:3px solid #1769d5;outline-offset:3px} [data-qf-atendimento] .qf-visita-opt__seletor{flex:none;width:23px;height:23px;border:2px solid #a9b9ca;border-radius:50%;background:#fff;box-sizing:border-box;margin-top:2px;display:block} [data-qf-atendimento] .qf-visita-opt[aria-checked="true"] .qf-visita-opt__seletor{border-color:#ec7111;background:radial-gradient(circle at center,#ec7111 0 6px,#fff 6.5px 100%)} [data-qf-atendimento] .qf-visita-opt__texto{display:block;min-width:0} [data-qf-atendimento] .qf-visita-opt__texto strong{display:block;font-size:16px;font-weight:800;line-height:1.3;color:#144f9b} [data-qf-atendimento] .qf-visita-opt__texto small{display:block;margin-top:6px;font-size:14px;font-weight:600;line-height:1.4;color:#365674} [data-qf-atendimento] .qf-at-whatsapp{display:flex;align-items:center;justify-content:center;gap:10px;margin:14px 0 8px;padding:12px 13px;min-height:48px;box-sizing:border-box;border-radius:13px;background:#e8f8ee;border:1.5px solid #93d6aa;color:#12663f!important;font-size:14px;line-height:1.3;font-weight:700;text-decoration:none!important;text-align:center} [data-qf-atendimento] .qf-at-whatsapp svg{width:23px;height:23px;flex:none;fill:#16a34a} [data-qf-atendimento] .qf-at-whatsapp:focus-visible{outline:3px solid #1769d5;outline-offset:2px} [data-qf-atendimento] .qf-at-whatsapp strong{font-weight:800} [data-qf-atendimento] .text--sm{font-size:14px!important;line-height:1.55!important} [data-qf-atendimento] form.stack{gap:18px} [data-qf-atendimento] .row .btn{min-width:0;flex:1} @media(max-width:390px){[data-qf-atendimento] .qf-visita-opt{padding:14px 12px;gap:11px}[data-qf-atendimento] .qf-visita-opt__texto strong{font-size:15px}[data-qf-atendimento] .qf-at-whatsapp{font-size:13px}} </style><p class="text--sm" data-at-progress>Etapa '+(step+1)+' de 4 — '+esc(stage.title)+'</p><progress aria-label="Etapa do pedido" max="4" value="'+(step+1)+'" style="width:100%"></progress><form class="stack" novalidate>'+(step===3?'<div data-at-session role="status" style="padding:10px 12px;background:#eef5ff;border:1px solid #c9dafa;border-radius:12px;color:#16395e;margin-bottom:12px">Confira seu pedido. Se ainda não entrou, você poderá entrar ao publicar.</div><h2 class="h3">Revise antes de publicar</h2><p class=\"text--sm\"><strong>Orçamento presencial:</strong> '+(a.visita_presencial==='sim'?'Sim · Pix de R$ 25,00 antes de liberar o pedido':'Não · sem visita paga')+'</p><details><summary>'+esc(a.servico)+' · '+esc(a.bairro)+', '+esc(a.cidade)+' — Ver resumo</summary><dl>'+questions(a).filter(q=>!['nome','contato','intencao','autorizacao','tipo','qualificacao'].includes(q.key)).map(q=>'<dt class="text--strong">'+esc(q.label)+'</dt><dd style="margin:4px 0 12px;overflow-wrap:anywhere">'+esc((q.choices||[]).find(c=>c[0]===a[q.key])?.[1]||a[q.key])+'</dd>').join('')+'</dl></details>':'')+field(active)+((active.key==='materiais'||(active.key==='autorizacao'&&!materialsApplicable(a.servico)))?
       '<fieldset class="card qf-visita-escolha" data-qf-visita-escolha style="margin:18px 0;padding:18px 16px;border-radius:18px;border:1.5px solid #dbe4ee"><legend class="text--strong" style="padding:0 8px">Como deseja receber seu orçamento?</legend>'+
       '<input type="hidden" data-qf-visita-value name="visita_presencial" value="'+(a.visita_presencial==='sim'?'sim':'nao')+'">'+
       '<div class="qf-visita-opcoes" role="radiogroup" aria-label="Como deseja receber seu orçamento?">'+
       '<button type="button" class="qf-visita-opt" data-qf-visita-opt="nao" role="radio" aria-checked="'+((a.visita_presencial||'nao')==='nao'?'true':'false')+'" aria-pressed="'+((a.visita_presencial||'nao')==='nao'?'true':'false')+'"><span class="qf-visita-opt__seletor" aria-hidden="true"></span><span class="qf-visita-opt__texto"><strong>Não, quero receber orçamentos grátis</strong><small>Sem visita paga</small></span></button>'+
       '<button type="button" class="qf-visita-opt" data-qf-visita-opt="sim" role="radio" aria-checked="'+(a.visita_presencial==='sim'?'true':'false')+'" aria-pressed="'+(a.visita_presencial==='sim'?'true':'false')+'"><span class="qf-visita-opt__seletor" aria-hidden="true"></span><span class="qf-visita-opt__texto"><strong>Sim, quero visita técnica presencial</strong><small>R$ 25,00 pelo Pix · pagamento necessário</small></span></button>'+
       '</div>'+
       '<p class="text--sm qf-visita-aviso" style="margin:18px 0 0;padding:14px 16px;background:#eef5ff;border:1px solid #bed3f5;border-radius:12px;color:#16395e;font-weight:600;line-height:1.5">A opção grátis não tem cobrança. Se escolher a visita técnica, o pedido ficará reservado até o Pix de R$ 25,00 ser confirmado. Só depois será enviado aos profissionais.</p></fieldset>':'')+(step===3?'<p><strong>'+ ('Pedido tradicional') +'</strong> · '+('Receba contato de até '+(Number(a.max_orcamentos)||4)+' profissionais.')+' Você decide se contrata. Contato protegido até o desbloqueio.</p>':'')+(active.key==='aceite_app'?'<p class="text--sm" style="padding:12px;border-radius:12px;background:#eef4ff;color:#204e89">'+(requiresInstalledApp()?'<strong>Aplicativo obrigatório.</strong> Ao marcar a concordância no Android, você será direcionado à Play Store. Depois, abra o Quem Faz instalado e faça seu pedido. '+(!inApp()?installText():'Você já está utilizando o aplicativo.'):(isIos()?'<strong>Pedido pelo iPhone.</strong> Continue pelo Safari. Depois de publicar, você pode adicionar o Quem Faz à Tela de Início.':'<strong>Pedido pelo computador.</strong> Continue neste navegador. Não é necessário instalar o aplicativo.'))+'</p>':'')+'<p role="alert" aria-live="assertive" data-at-error style="color:#9b261c;font-weight:700;line-height:1.45"></p>'+(step===3&&questionIndex===stage.questions.length-1?'<p class="text--sm" style="margin:0;color:#46566b">Ao tocar em Publicar grátis, você pode publicar sem cadastro. Entrar com Google ou telefone é opcional.</p>':'')+'<a class="qf-at-whatsapp" href="https://wa.me/5535998845703?text=Ol%C3%A1!%20Sou%20cliente%20do%20Quem%20Faz%20Servi%C3%A7os%20e%20estou%20com%20dificuldade%20para%20preencher%20ou%20publicar%20meu%20pedido.%20Pode%20me%20ajudar%3F" target="_blank" rel="noopener noreferrer" aria-label="Falar com o suporte do Quem Faz no WhatsApp (abre nova aba)"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.058-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.297-.496.1-.198.05-.372-.025-.52-.075-.149-.67-1.612-.916-2.207-.242-.579-.487-.5-.67-.51-.173-.009-.372-.01-.57-.01-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.488 1.693.625.712.227 1.36.195 1.872.118.571-.085 1.758-.718 2.006-1.411.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.36-.214-3.741.981.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.002-5.44 4.43-9.868 9.874-9.868a9.8 9.8 0 0 1 6.985 2.893 9.8 9.8 0 0 1 2.89 6.987c-.003 5.441-4.43 9.869-9.866 9.87m8.403-18.276A11.92 11.92 0 0 0 12.043 0C5.463 0 .108 5.354.105 11.935c-.001 2.104.549 4.16 1.595 5.973L0 24l6.335-1.662a11.97 11.97 0 0 0 5.708 1.454h.005c6.58 0 11.938-5.354 11.941-11.935a11.9 11.9 0 0 0-3.536-8.448Z"/></svg><span>Precisa de ajuda? <strong>Fale no WhatsApp</strong></span></a>'+'<div class="row" style="background:var(--surface,#fff);padding:18px 0 12px;gap:12px"><button type="button" class="btn btn--outline" data-at-back'+'>Voltar</button><button type="submit" class="btn btn--primary" '+(step===3&&questionIndex===stage.questions.length-1?'data-at-publish':'')+'>'+(step===3&&questionIndex===stage.questions.length-1?(a.visita_presencial==='sim'?'Pagar visita para publicar · R$ 25,00':'Publicar grátis'):'Continuar')+'</button></div></form>';
      // Botões Sim/Não ficam separados dos rádios das perguntas antigas.
      // Isso impede a visita opcional de interferir na seleção do serviço.
      area.querySelectorAll('[data-qf-visita-opt]').forEach(btn=>btn.onclick=()=>{
        const valor=btn.dataset.qfVisitaOpt==='sim'?'sim':'nao';
        const hidden=area.querySelector('[data-qf-visita-value]');
        if(hidden)hidden.value=valor;
        a.visita_presencial=valor;
        area.querySelectorAll('[data-qf-visita-opt]').forEach(b=>{
          const active=b.dataset.qfVisitaOpt===valor;
          b.setAttribute('aria-pressed',active?'true':'false');
          b.setAttribute('aria-checked',active?'true':'false');
        });
      });
      const cepInput=active.key==='cep'?area.querySelector('#at-cep'):null;
      if(cepInput){
        const box=area.querySelector('[data-cep-endereco]');
        const mostrar=texto=>{box.textContent=texto;box.style.display=texto?'':'none';};
        let consultando='';
        const buscar=async()=>{
          const digits=cepInput.value.replace(/\D/g,'');
          if(a.__cepValidado&&a.__cepValidado===digits)return;
          if(a.__cepValidado){delete a.__cepValidado;delete a.__bairroCep;delete a.__ruaCep;a.cidade='';a.uf='';a.bairro='';}
          if(digits.length!==8){consultando='';mostrar('');return;}
          if(consultando===digits)return;
          consultando=digits;area.querySelector('[data-error=cep]').textContent='';mostrar('Buscando endereço…');
          try{
            const loc=await consultarCep(digits);
            if(!cepInput.isConnected||cepInput.value.replace(/\D/g,'')!==digits)return;
            a.cep=loc.cep;a.__cepValidado=loc.cep;a.cidade=loc.cidade;a.uf=loc.uf;a.bairro=loc.bairro;a.__bairroCep=loc.bairro;a.__ruaCep=loc.rua||'';
            mostrar('📍 '+enderecoCep(a));
          }catch(err){
            if(!cepInput.isConnected||cepInput.value.replace(/\D/g,'')!==digits)return;
            consultando='';mostrar('');area.querySelector('[data-error=cep]').textContent=err.message;
          }
        };
        cepInput.addEventListener('input',buscar);
        buscar();
      }
      area.querySelector('form').onsubmit=async e=>{
        e.preventDefault();if(busy)return;track('form_start',null,true);area.querySelectorAll('[role="alert"]').forEach(el=>el.textContent='');read();
        if(active.key==='cep'){
          const digits=String(a.cep||'').replace(/\D/g,'');
          if(a.__cepValidado!==digits){
            const error=area.querySelector('[data-error=cep]'),submit=area.querySelector('button[type=submit]');
            if(!/^\d{8}$/.test(digits)){error.textContent='Informe um CEP com 8 números.';return;}
            busy=true;submit.disabled=true;submit.textContent='Consultando CEP…';
            try{
              const loc=await consultarCep(digits);
              // Nunca manter cidade/bairro da consulta anterior após mudar o CEP.
              a.cep=loc.cep;a.__cepValidado=loc.cep;a.cidade=loc.cidade;a.uf=loc.uf;a.bairro=loc.bairro;a.__bairroCep=loc.bairro;a.__ruaCep=loc.rua||'';
            }catch(err){error.textContent=err.message;return;}
            finally{busy=false;if(submit.isConnected){submit.disabled=false;submit.textContent='Continuar';}}
          }
        }
        const list=[active];
        for(const q of list){const error=validate(q,a[q.key],a);if(error){track('validation_error',q.key);const el=area.querySelector('[data-error="'+q.key+'"]')||area.querySelector('[data-at-error]');el.textContent=error;area.querySelector('#at-'+q.key)?.focus();return;}}
        if(active.key==='aceite_app'&&requiresInstalledApp()&&!inApp()){area.querySelector('[data-at-error]').innerHTML='Para continuar, abra o aplicativo Quem Faz instalado no celular. A Play Store não confirma a instalação ao navegador. '+installText();return;}if(questionIndex<stages(a)[step].questions.length-1){questionIndex++;draw();}else if(step<3){track(['step_service_completed','step_location_completed','step_options_completed'][step],null,true);step++;questionIndex=0;draw();}else {const err=validAll(a);if(err){area.querySelector('[data-at-error]').textContent=err;return;}publish();}
      };
      area.querySelector('[data-at-back]').onclick=()=>{if(busy)return;read();if(questionIndex===0&&!stages(a).slice(0,step).some(s=>s.questions.length)){if(params.embedded&&root.QFPedidoHome)root.QFPedidoHome.start();else root.navigate('/',true);return;}if(questionIndex>0)questionIndex--;else if(step>0){do{step--;}while(step>0&&!stages(a)[step].questions.length);questionIndex=stages(a)[step].questions.length-1;}draw();};
      if(active.key==='aceite_app'){
        const agreement=area.querySelector('#at-aceite_app');
        agreement.addEventListener('change',()=>{
          read();
          if(!agreement.checked||inApp()||!requiresInstalledApp())return;
          const status=area.querySelector('[data-at-error]');
          status.textContent='Abrindo a instalação do Quem Faz. Depois, abra o aplicativo para fazer seu pedido.';
          // Acesse a loja somente após o toque do cliente; nunca abra automaticamente.
          if(/Android/i.test(root.navigator?.userAgent||''))root.location.assign(STORE_URL);
          else status.textContent='No iPhone, adicione Quem Faz à Tela de Início pelo Safari e depois abra o aplicativo instalado.';
        });
      }
      for(const key of ['servico','tipo','urgencia']){
        const inputs=area.querySelectorAll('#at-'+key+', input[name="at-'+key+'"]');inputs.forEach(input=>input.addEventListener('change',()=>{
          if(busy)return;read();if(key==='servico'){delete a.orcamento;for(const q of questions(a)){const label=area.querySelector('label[for="at-'+q.key+'"]');if(label)label.textContent=q.label;}return;}
          if(key==='tipo'&&a.tipo!=='garante')delete a.qualificacao;
          draw();
        }));
      }
    };
    const publish=async()=>{
        if(busy)return;
        const publishError=message=>{
          const status=area.querySelector('[data-at-error]');
          if(!status)return;
          status.textContent=message;
          status.style.cssText='display:block;background:#fff2ed;border:1px solid #ffb0a2;color:#9b261c;font-weight:750;padding:12px 14px;border-radius:12px;line-height:1.45;';
          try{status.scrollIntoView({block:'center',behavior:'smooth'});}catch(_){}
        };
        if(!requiresInstalledApp())a.aceite_app='sim';
        if(a.aceite_app!=='sim'||(requiresInstalledApp()&&!inApp())){publishError(requiresInstalledApp()?'É necessário abrir o aplicativo Quem Faz instalado para publicar e receber contatos.':'Marque a concordância para publicar o pedido pelo navegador.');return;}
        // Preserva as respostas para uma nova tentativa e evita enviar o prefixo internacional ao login visitante.
        a.contato=normalizeClientPhone(a.contato);
        inMemoryDraft={answers:a,step,questionIndex,categoryId};
        busy=true;const button=area.querySelector('[data-at-publish]');button.disabled=true;button.textContent='Verificando acesso…';area.querySelectorAll('input,select,textarea,[data-at-back]').forEach(el=>el.disabled=true);
        track('submit');let phase='access';
        try{
          const Cloud=root.QFCloud;if(!Cloud||!Cloud.enabled)throw Error('Conecte-se à internet para publicar com segurança.');
          // Verifica cobertura antes de criar conta de visitante ou publicar pedido.
          // Falha fechada: se a consulta estiver indisponível, não promete atendimento.
          const categoriaCobertura=category(a.servico)?.id;
          if(!categoriaCobertura)throw Error('Selecione um serviço válido para verificar a cobertura.');
          if(button.isConnected)button.textContent='Verificando profissionais na região…';
          const sb=Cloud.client||Cloud.supabase||root.supabase;
          if(!sb?.rpc)throw Error('Não foi possível verificar os profissionais da região. Tente novamente em instantes.');
          const {data:cobertura,error:erroCobertura}=await sb.rpc('qf_cobertura_regiao',{
            p_categoria:categoriaCobertura,p_cidade:a.cidade,p_uf:a.uf,p_lat:null,p_lng:null
          });
          if(erroCobertura||!cobertura||cobertura.ok!==true)throw Error('Não foi possível verificar a cobertura. Tente novamente em instantes.');
          if(Number(cobertura.profissionais||0)<1){
            track('validation_error','sem_cobertura');
            publishError('Ainda não temos profissionais de '+a.servico+' que atendam '+a.cidade+' / '+a.uf+'. Seu pedido não foi publicado para evitar que você fique esperando sem resposta.');
            return;
          }
          let current=currentUser;
          if(!root.QFClienteAcesso?.guest)throw Error('Atualize a página para publicar seu pedido sem cadastro.');
          // Publicação sem cadastro é o caminho padrão: a função de visitante cria
          // uma sessão limitada no servidor, sem exigir Google ou senha.
          // Não abrir formulário de login: em caso de falha, preservar o pedido e mostrar erro.
          try{
            current=await root.QFClienteAcesso.existing(a.contato) || await root.QFClienteAcesso.guest(a.nome,a.contato);
          }catch(guestError){
            console.warn('Quem Faz: publicação de visitante indisponível',guestError);
            publishError('Não conseguimos concluir a publicação: '+String(guestError?.message||'tente novamente')+'. Seus dados foram preservados. Tente novamente.');
            return;
          }
          currentUser=current;
          // A identidade vem do login; o contato usado no pedido deve ser o contato do próprio perfil.
          // Pedir confirmação quando o telefone digitado diverge, sem trocar de conta nem apagar o rascunho.
          const phone=normalizeClientPhone;
          const accountPhone=phone(current.whatsapp||current.telefone);
          if(accountPhone&&accountPhone!==phone(a.contato)){
            a.contato=accountPhone;
            publishError('Você está logado, mas o celular informado é diferente do cadastro. Usaremos seu número cadastrado (final '+accountPhone.slice(-4)+'). Toque em Publicar grátis novamente para confirmar.');
            track('validation_error','telefone_cadastrado');
            return;
          }
          phase='publish';if(button.isConnected)button.textContent='Publicando…';
          const c=category(a.servico),at=payload(a,id,c.id);
          if(accountPhone)at.contato=accountPhone;
          if(!root.QFAcompanhamento)throw Error('Atualize a página para proteger o acompanhamento do pedido.');
          const segredo=root.QFAcompanhamento.draft(id);at.segredo_acompanhamento=segredo;
          const req=await Cloud.createCall({clienteId:current.id,categoriaId:c.id,descricao:at.detalhes,endereco:{cidade:a.cidade,uf:a.uf,bairro:a.bairro,cep:''},urgencia:a.urgencia,atendimento:at,prioridade:false,maxOrcamentos:Number(a.max_orcamentos)});
          // Exibir solicitação logo após publicar, mas nunca como Pix pago sem Efí.
          if(a.visita_presencial==='sim')req.visitaPresencialStatus='solicitada';
          root.QFAcompanhamento.remember(req.id,segredo);
          // Só registra conversão após o servidor confirmar um pedido com ID.
          // O módulo de aquisição ignora pedidos aguardando Pix e evita duplicidade por ID.
          try{root.QFClientAcquisition?.published?.(req,c.id);}catch(_){/* medição não bloqueia o pedido */}
          try{root.sessionStorage.removeItem('qf_atendimento_key');}catch(_){}
          inMemoryDraft=null;
          await clearGoogleDraft();
          try{root.sessionStorage.removeItem('qf_google_publish_pending');}catch(_){}
          // Pedidos de visita permanecem reservados: só ficam visíveis após Pix Efí confirmado no servidor.
          redirecting=true;
          const aguardandoVisita=!!req.aguardandoPagamento;
          if(aguardandoVisita){
            area.innerHTML='<section class="card stack" style="padding:20px;border-radius:16px"><h2>Falta confirmar o Pix de R$ 25,00</h2><p>Seu pedido está reservado e ainda não foi enviado aos profissionais. Após a confirmação do pagamento, ele será publicado automaticamente.</p><button class="btn btn--primary" type="button" data-qf-visita-pagar="'+esc(req.id)+'">Pagar visita técnica · R$ 25,00</button><p class="text--sm">Você também pode acompanhar o pagamento em Meus pedidos.</p></section>';
          }else if(root.QFPedidoHome){await root.QFPedidoHome.published(req,current);}
          else area.innerHTML='<section class="card stack"><h2>Pedido publicado!</h2><p>Estamos buscando profissionais para você.</p></section>';
          if(a.visita_presencial==='sim'){
            try{
              if(!root.QFVisita)throw Error('Atualize o aplicativo para pagar a visita.');
              await root.QFVisita.abrir({id:req.id});
            }catch(visitError){
              root.PU?.toast?.('Visita ainda não paga: '+String(visitError?.message||'abra Meus pedidos para gerar o Pix.'),'warning',7000);
            }
          }
          return;
        }catch(e){
          track(phase==='access'?'access_error':'publish_error',phase==='access'?'access_failed':'publish_failed');
          const reason=String(e?.message||'Não foi possível publicar. Confira os dados e tente novamente.')
            .replace(/respostas_invalidas_ou_sem_autorizacao|resposta_obrigatoria:.*/,'Revise as respostas do serviço e confirme a autorização antes de publicar.')
            .replace(/pedido_duplicado/i,'Já existe um pedido semelhante para este celular. Consulte Meus pedidos para acompanhar o pedido existente. Se precisar de outro serviço, altere os dados do pedido.')
            .replace(/localizacao_indisponivel.*/,'Não foi possível localizar sua cidade. Confira cidade e estado e tente novamente.');
          publishError('O pedido ainda não foi publicado. '+reason+' Seus dados continuam preenchidos.');
        }
        finally{if(!redirecting){busy=false;area.querySelectorAll('input,select,textarea,[data-at-back]').forEach(el=>el.disabled=false);if(params.compact&&area.querySelector('#at-contato'))area.querySelector('#at-contato').value=a.contato||'';if(button.isConnected){button.disabled=false;button.textContent=params.compact?'Publicar pedido grátis':'Publicar grátis';}}}
    };
    if(params.compact)drawCompact();else draw();
    // Após OAuth, apresentar a revisão aprovada. Não publicar silenciosamente e nem voltar ao início.
    if(fromGoogle&&reuse&&oldDraft.oauth&&box.isConnected){
      const status=area.querySelector('[data-at-error]');
      if(status)status.textContent='Pedido recuperado! Confira os dados e toque em Publicar grátis para enviar aos profissionais.';
    }
  }
  async function enrich(reqs) {
    if(!reqs.length || !root.QFCloud?.client)return reqs;
    // Fail closed: no stale normal-price action while the metadata could not load.
    const res=await root.QFCloud.client.rpc('qf_atendimento_info',{p_ids:reqs.map(r=>r.id).slice(0,500)});
    if(res.error)throw Error('Não foi possível conferir a modalidade dos pedidos. Atualize a lista.');
    for(const row of res.data||[]){const r=reqs.find(x=>x.id===row.chamado_id);if(r){r.atendimentoTipo=row.tipo;r.maxOrcamentos=Number(row.max_orcamentos)||4;r.limiteParticipantes=r.maxOrcamentos;}}
    // Nunca confiar no formulário para afirmar que a visita está paga.
    try{
      const visitas=await root.QFCloud.client.rpc('qf_visita_info_chamados',{p_ids:reqs.map(r=>r.id).slice(0,500)});
      if(!visitas.error)for(const row of visitas.data||[]){
        const r=reqs.find(x=>x.id===row.chamado_id);
        if(r){r.visitaPresencialStatus=row.visita_status;r.visitaPresencialValorCentavos=Number(row.visita_valor_centavos||2500);}
      }
    }catch(err){console.warn('Quem Faz: erro ao consultar status da visita presencial',err);}
    return reqs;
  }
  // O código permanece disponível ao cliente durante toda a sessão, inclusive após navegar ou atualizar.
  function codigoFixo(user){root.document.querySelector('[data-qf-codigo-fixo]')?.remove();}
  function install(Screens) {
    const oldCadastro=Screens.authCadastro,oldAnon=Screens.afterRenderAnon,oldAfter=Screens.afterRender;
    Screens.authCadastro=p=>p.role==='cliente'?html():oldCadastro(p);
    Screens.clienteNovoPedidoRender=()=>html();
    Screens.afterRenderAnon=function(p,c,params){if(p==='/auth/:role/cadastro'&&params.role==='cliente'){mount(c,params,null);return;}return oldAnon?.apply(this,arguments);};
    Screens.afterRender=function(p,c,params,user){const result=p==='/cliente/novo-pedido/:catId'?mount(c,params,user):oldAfter?.apply(this,arguments);if(p.startsWith('/cliente/'))codigoFixo(user);else root.document.querySelector('[data-qf-codigo-fixo]')?.remove();return result;};
  }
  if (root.document) root.document.addEventListener('click',async function(e){
    const button=e.target.closest('[data-at-admin]');if(!button)return;
    const Cloud=root.QFAdminCloud;if(!Cloud?.client)return;
    button.disabled=true;
    try{
      const res=await Cloud.client.rpc('qf_atendimento_respostas',{p_id:button.getAttribute('data-at-admin')});
      if(res.error || !res.data)throw Error('Não foi possível consultar o atendimento.');
      const a=res.data;
      root.PU.openSheet('<h2 class="h3">Atendimento automático</h2><dl>'+questions(a).map(q=>'<dt class="text--strong">'+esc(q.label)+'</dt><dd>'+esc((q.key==='orcamento'&&a.orcamento_faixa?budgetLabel(a.orcamento_faixa,a.servico):a[q.key])??(q.key==='orcamento'?(a.orcamento_centavos==null?'A combinar':(a.orcamento_centavos/100).toFixed(2)):''))+'</dd>').join('')+'<dt>Registro no servidor</dt><dd>'+esc(a.registrado_em)+'</dd></dl>');
    }catch(error){root.PU.toast(error.message,'danger');}finally{button.disabled=false;}
  });
  return {tipoPorOrcamento,questions,stages,materialsApplicable,budgetChoices,budgetLabel,validate,validAll,budget,payload,consultarCep,html,mount,enrich,install,hasGoogleDraft,hasActiveDraft,saveDraftForGoogle};
});
