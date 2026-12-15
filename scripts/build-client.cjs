// Mantém index.html como fonte revisável. Publica scripts menores, em paralelo, sem bloquear o HTML.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash}=require('node:crypto');
const esbuild = require('esbuild');
const addProfessionalTools = require('./qf-tools-integration.cjs');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist');
// Impede publicar um atendimento cujo arquivo JavaScript tenha erro de sintaxe.
new vm.Script(fs.readFileSync(path.join(root, 'qf-atendimento.js'), 'utf8'), {filename:'qf-atendimento.js'});
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const skip = new Set(['.git','node_modules','dist','tests','scripts','supabase','docs','android-notification-fix','.gitignore','package.json','package-lock.json','vercel.json']);
for (const name of fs.readdirSync(root)) {
  if (skip.has(name) || (name.startsWith('.') && name !== '.well-known')) continue;
  fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true});
}
// Vincula a medição ao fluxo web da propriedade GA4 configurada na hospedagem.
const ga4MeasurementId = (process.env.QF_GA4_MEASUREMENT_ID || '').trim();
if (ga4MeasurementId) {
  if (!/^G-[A-Z0-9]{4,20}$/.test(ga4MeasurementId)) throw Error('QF_GA4_MEASUREMENT_ID inválido');
  const trackingPath = path.join(out, 'qf-conversao.js');
  const tracking = fs.readFileSync(trackingPath, 'utf8');
  const ga4Default = "ga4: ''";
  if (!tracking.includes(ga4Default)) throw Error('Configuração padrão de GA4 ausente');
  fs.writeFileSync(trackingPath, tracking.replace(ga4Default, 'ga4: ' + JSON.stringify(ga4MeasurementId)));
}
// Renova os arquivos do painel admin no navegador após a atualização financeira.
const adminDistPath = path.join(out, 'admin.html');
if (fs.existsSync(adminDistPath)) {
  const previousAdmin = addProfessionalTools(fs.readFileSync(adminDistPath, 'utf8'), 'admin.html');
  const newAdmin = previousAdmin
    .replace("const r = await client.rpc('qf_admin_excluir_chamados', { p_ids: requested });\n      if (r.error) throw r.error;", "const r = await client.rpc('qf_admin_excluir_chamados', { p_ids: requested });\n      if (r.error) { if (r.error.code === '23503' || /foreign key constraint/i.test(r.error.message || '')) throw new Error('Este pedido possui histórico de negociação ou financeiro vinculado. Para preservar pagamentos e auditoria, ele não pode ser apagado do banco. Use Editar para cancelar o pedido, mantendo o histórico.'); throw r.error; }")
    .replace('qf-admin-financeiro.js?v=visita-manual-20261030', 'qf-admin-financeiro.js?v=receitas-planos-20261031')
    .replace('qf-admin-cadastro-pago.js?v=20261030-credito-avulso', 'qf-admin-cadastro-pago.js?v=sem-pre-cadastros-20261031');
  fs.writeFileSync(adminDistPath, newAdmin);
}
let html=addProfessionalTools(fs.readFileSync(path.join(root,'index.html'),'utf8'), 'index.html');
html=require('./prepare-plantao-gratuito.cjs')(html);
// Torna o WhatsApp já usado nos formulários acessível no menu da página inicial.
const homeContact = '<a href="https://wa.me/5535998845703" target="_blank" rel="noopener noreferrer" aria-label="Contato da Quem Faz pelo WhatsApp (abre nova aba)">Contato</a>';
const homeMenuContactAnchor = '<button type="button" data-desk-go="qf-sec-como">Como funciona</button>';
html = html.replaceAll(homeMenuContactAnchor, homeMenuContactAnchor + homeContact)
  .replace('<button type="button" data-support-open>Ajuda</button><button type="button" data-nav="/como-funciona">', homeContact + '<button type="button" data-support-open>Ajuda pelo site</button><button type="button" data-nav="/como-funciona">');
const aboutLink = '<a href="/sobre/">Sobre o Quem Faz</a>';
html = html
  .replace('<a href="/assets/aprovado/creditos-cidades.txt">Créditos das fotos</a>', aboutLink + '$&')
  .replace('<a href="./privacidade/">Política de privacidade</a><a href="./excluir-conta/">Excluir conta</a></nav>', aboutLink + '$&');
// Destaca serviços locais no HTML inicial e na home renderizada pelo aplicativo.
html = html
  .replace("['Santo André', 'santo-andre-cidade'", "['Eletricista em Santo André', 'santo-andre-cidade'")
  .replace("['ABC Paulista', 'abc-cidade'", "['Encanador em São Bernardo', 'abc-cidade'")
  .replace("Encontre profissionais da região para serviços residenciais e comerciais.</p>", "Precisa de uma faxina no ABC? Veja como pedir orçamento de <a href=\"/servicos/diarista/santo-andre/\">diarista em Santo André</a>.</p>");
// Atualiza os arquivos de cobertura também nos navegadores que já visitaram a home.
html=html.replaceAll('qf-home-refresh.css?v=12.3.2','qf-home-refresh.css?v=20261105-alinhamento2').replaceAll('qf-mapa-regioes.js?v=12.3.2','qf-mapa-regioes.js?v=20261105-alinhamento2');
// Textos públicos alinhados ao fluxo atual; remove benefícios descontinuados.
html=html.replaceAll(",'Calculadora para ter ideia do preço antes de pedir'",'')
 .replaceAll('Pedir é grátis. Acesso por telefone e senha','Publique seu pedido grátis e acompanhe em Meus pedidos')
 .replaceAll('Acesso por telefone e senha','Acompanhe em Meus pedidos')
 .replaceAll('Conversa pelo chat no Plano Livre; WhatsApp no avulso','Negocie diretamente com o cliente')
 .replaceAll('Acompanhe as respostas e conversas em Meus pedidos','Acompanhe seu pedido em Meus pedidos')
 .replaceAll('Só até 4 profissionais veem o seu WhatsApp','Seu contato é liberado apenas a quem desbloqueia seu pedido')
 .replaceAll('No app, o aviso de pedido novo toca alto mesmo com o celular no bolso','Acompanhe as oportunidades pelo aplicativo');
// Mesma orientação do anúncio na home, inclusive no HTML inicial antes de carregar o app.
html=html.replace('Publique seu pedido grátis e encontre profissionais da sua região.','Descreva o serviço, publique grátis e compare as propostas que receber.')
 .replace('É grátis. Crie seu acesso com telefone e senha ao publicar.','Descreva o serviço e publique seu pedido grátis.');
// O login de profissional já cadastrado não deve reativar benefícios de teste.
// O erro 403 na chamada de preparação de acesso impedia até o usuário com Pix aprovado de entrar.
// A assinatura, o pagamento e a checagem de direitos permanecem no servidor.

html=html.replace("p_teste:!!(trialDraft && trialDraft.email===String(user.email||'').toLowerCase()),","p_teste:true,");
html=html.replace("p_documento:trialDraft?.documento||'',p_telefone:trialDraft?.telefone||''","p_documento:trialDraft?.documento||data.cpf||data.cnpj||localStorage.getItem(pendingCpfKey(user.email))||localStorage.getItem(pendingCnpjKey(user.email))||'',p_telefone:trialDraft?.telefone||data.telefone||meta.qf_telefone||''");
html=html.replace("global.navigate(r.needsConfirmation?'/auth/profissional/login':'/profissional/carteira',true);","global.navigate(r.needsConfirmation?'/auth/profissional/login':'/profissional/home',true);");
html=html.replace("global.navigate(planoId ? '/profissional/carteira' : '/profissional/home', true);","global.navigate('/profissional/home', true);");
// A cortesia é administrativa; não oferecer controles técnicos no cadastro público.
html=html.replace(/<label[^>]*><input type="checkbox" name="cortesiaLivre"[^>]*>Recebi uma cortesia da equipe Quem Faz \(será validada pelo servidor\)\.<\/label>/g,'<input type="hidden" name="cortesiaLivre" value="">');
// Uma sessão de cliente não deve capturar a entrada de profissionais.
html=html.replace('if (found && found.route.anon && global.QFCloud && !currentSession()) {',`if (found && /^\\/auth\\/profissional\\/(login|cadastro)$/.test(path) && currentSession()?.role === 'cliente') { renderAnon(found); return; }
    if (found && found.route.anon && global.QFCloud && !currentSession()) {`);
// Uma identidade Google não traz qf_role por padrão. Sem fallback, a sincronização
// recusava o usuário antes de ler qf_profiles, mesmo com perfil de cliente existente.
const googleRoleBefore="const role = expectedRole || meta.qf_role;";
if (!html.includes(googleRoleBefore)) throw Error('ensureProfile: regra de papel ausente');
html=html.replace(googleRoleBefore,`const googleIdentity = user.app_metadata?.provider === 'google' || (Array.isArray(user.identities) && user.identities.some(i => i.provider === 'google'));
    const role = expectedRole || meta.qf_role || (googleIdentity ? 'cliente' : null);`);
html=html.replace("nome: data.nome || meta.qf_nome || user.email || 'Usuário',","nome: data.nome || meta.qf_nome || meta.full_name || meta.name || user.email || 'Usuário',");

// Entrada persistente opcional do profissional: alterações limitadas ao HTML público.
function patchProfLoginOnce(before, after, name) {
  const count = html.split(before).length - 1;
  if (count !== 1) throw Error('Login profissional: ' + name + ' encontrado ' + count + ' vezes');
  html = html.replace(before, after);
}
patchProfLoginOnce("                '<button class=\"btn btn--primary\" type=\"submit\">Entrar</button>' +\n              '</form>' +\n              '<div class=\"divider-label\">ou</div>' +", "                '<label class=\"qf-lp-remember\" for=\"qf-lp-remember\"><input id=\"qf-lp-remember\" type=\"checkbox\" name=\"manterConectado\" checked><span><strong>Manter conectado neste aparelho</strong><small>Entrar automaticamente sem digitar a senha. Em aparelho compartilhado, desmarque.</small></span></label>' +\n                '<button class=\"btn btn--primary\" type=\"submit\">Entrar</button>' +\n              '</form>' +\n              '<div class=\"divider-label\">ou</div>' +", "checkbox na tela");
patchProfLoginOnce("      const form = content.querySelector('#login-form');\n      const forgot = content.querySelector('#qf-forgot-password');", "      const form = content.querySelector('#login-form');\n      const rememberProf = params.role === 'profissional' && form ? form.querySelector('[name=\"manterConectado\"]') : null;\n      if (rememberProf) { try { rememberProf.checked = localStorage.getItem('qf_prof_keep_login') !== '0'; } catch (_) {} }\n      const forgot = content.querySelector('#qf-forgot-password');", "inicializar escolha");
patchProfLoginOnce("          if (!res.ok) { PU.toast(res.error || 'Não foi possível entrar.', 'danger'); return; }\n          if (res.mustChangePassword", "          if (!res.ok) { PU.toast(res.error || 'Não foi possível entrar.', 'danger'); return; }\n          if (params.role === 'profissional' && rememberProf) {\n            // Salva somente a escolha. O Supabase guarda/renova tokens, nunca a senha em texto.\n            try { localStorage.setItem('qf_prof_keep_login', rememberProf.checked ? '1' : '0'); } catch (_) {}\n          }\n          if (res.mustChangePassword", "salvar escolha em login válido");
patchProfLoginOnce("    if (global.QFCloud && global.QFCloud.enabled) global.QFCloud.prepareLocalState();\n    await route();", "    if (global.QFCloud && global.QFCloud.enabled) global.QFCloud.prepareLocalState();\n    // Recupera sessão de profissional já autenticado antes da rota de login abrir.\n    // Não armazena senhas; o Supabase valida os tokens salvos neste aparelho.\n    if (global.QFCloud && global.QFCloud.enabled && global.QFCloud.client) {\n      try {\n        const path = currentPath();\n        const installed = !!(global.QFApp && global.QFApp.isNativeApp && global.QFApp.isNativeApp()) ||\n          !!(global.matchMedia && (global.matchMedia('(display-mode: standalone)').matches || global.matchMedia('(display-mode: fullscreen)').matches)) ||\n          /(?:^|[?&])source=twa(?:&|$)/.test(location.search);\n        const loginScreen = path === '/auth/profissional/login';\n        if (loginScreen || path.startsWith('/profissional/') || (path === '/' && installed)) {\n          const auth = await global.QFCloud.client.auth.getSession();\n          if (auth.error) throw auth.error;\n          const persisted = auth.data && auth.data.session;\n          if (persisted && persisted.user && persisted.user.user_metadata && persisted.user.user_metadata.qf_role === 'profissional') {\n            const keep = localStorage.getItem('qf_prof_keep_login') !== '0';\n            if (!keep) {\n              // Sem consentimento para lembrar: encerra a sessão local na próxima abertura.\n              await global.QFCloud.signOut();\n              if (path !== '/auth/profissional/login') history.replaceState(null, '', location.pathname + location.search + '#/auth/profissional/login');\n            } else {\n              const restored = await global.QFCloud.syncForCurrentSession(true);\n              const recovery = sessionStorage.getItem('qf_password_recovery') === '1' || /(?:^|[?&])type=recovery(?:&|$)/.test(location.search);\n              if (restored && restored.role === 'profissional' && !recovery && (loginScreen || (path === '/' && installed))) {\n                history.replaceState(null, '', location.pathname + location.search + '#/profissional/home');\n              }\n            }\n          }\n        }\n      } catch (error) { console.warn('Quem Faz: recuperação automática de sessão profissional', error); }\n    }\n    await route();", "retomar sessão no app antes de renderizar");
patchProfLoginOnce("if (p.tipo === 'cliente') await syncClientCalls(res.data.user.id); else await syncProfessionalCalls(res.data.user.id);", "if (p.tipo === 'cliente') await syncClientCalls(res.data.user.id);\n      else { try { await syncProfessionalCalls(res.data.user.id); } catch (error) { console.warn('Quem Faz: pedidos atualizarão após entrar', error); } }", "erro temporário de pedidos não cancela login");
patchProfLoginOnce("if (role === 'profissional') await syncProfessionalCalls(user.id);", "if (role === 'profissional') { try { await syncProfessionalCalls(user.id); } catch (error) { console.warn('Quem Faz: pedidos temporariamente indisponíveis', error); } }", "erro temporário de pedidos não invalida sessão");
html=html.replace('</head>','<style>.qf-lp-remember{display:flex;align-items:flex-start;gap:12px;cursor:pointer;margin:-4px 0 10px;line-height:1.3;color:#173653;font-size:14px}.qf-lp-remember input{width:21px;height:21px;min-width:21px;margin:2px 0 0;accent-color:#1865d2;cursor:pointer}.qf-lp-remember span{display:grid;gap:4px}.qf-lp-remember strong{font-weight:800}.qf-lp-remember small{font-size:12px;color:#50647c;line-height:1.45}</style></head>');
html=html.replace(/const APP_VERSION = '[^']+'/,"const APP_VERSION = '12.3.13'");
html=html.replace(/qf-livre\.js\?v=[^"']+/g,'qf-livre.js?v=planos-simples-20261206');
html=html.replace(/qf-client-acquisition\.js\?v=[^"']+/g,'qf-client-acquisition.js?v=servicos-nov26-20261102').replace(/qf-conversao\.js\?v=[^"']+/g,'qf-conversao.js?v=servicos-nov26-20261102');
// Não expõe links privados de verificação/recuperação a plataformas de medição.
const authTokenCheck = String.raw`/^#\/auth\/cliente\/(verificar|redefinir)\//.test(location.hash)`;
html=html.replace("!function(f,b,e,v,n,t,s){if(f.fbq)return;", "if (!("+authTokenCheck+")) { !function(f,b,e,v,n,t,s){if(f.fbq)return;")
 .replace("fbq('track','PageView');", "fbq('track','PageView'); }");
const googleTag='<script async src="https://www.googletagmanager.com/gtag/js?id=AW-18273159663"></script>';
html=html.replace(googleTag,'<script>if (!('+authTokenCheck+')) { var tag=document.createElement("script");tag.async=true;tag.src="https://www.googletagmanager.com/gtag/js?id=AW-18273159663";document.head.appendChild(tag); }</script>');
// Medicao Google Ads: a unica conversao que vale e 'Pedido publicado', disparada em qfGoogleLead()
// depois que o Supabase confirma o pedido. O page_view automatico entrava no painel como
// 'Visualizacao de pagina' e contava cada visita como resultado, inflando o custo por pedido.
html=html.replace(/gtag\('config',\s*'AW-18273159663'\)/g,"gtag('config', 'AW-18273159663', { send_page_view: false });");
html=html.replaceAll('e chamar você no WhatsApp.','e conversar com você aqui.');
html=html.replaceAll('Sem cadastro obrigatório · Pedido gratuito','Pedido gratuito · Acesso por telefone e senha').replaceAll('Grátis e sem cadastro.','Grátis. Acompanhe tudo aqui mesmo.');
html=html.replace('    const found = matchRoute(path);',"    if (global.QFPedidoHome?.isInlinePath(path)) { global.QFPedidoHome.openPath(path); return; }\n    const found = matchRoute(path);");
// Clientes permanecem na home inclusive com sessão ativa; preserva a entrada profissional.
// A vitrine pública aprovada é a entrada tanto de visitantes como de clientes e profissionais conectados.
// A sessão continua ativa; o profissional entra no painel pelo botão "Quero oferecer meus serviços".
html=html.replace("if (found && found.route.publicPage) { renderAnon(found); return; }", "if (found && (found.route.publicPage || path === '/')) { renderAnon(found); return; }");
html=html.replace('function userIsEditing() {','function userIsEditing() { if (global.QFPedidoHome?.isBusy()) return true;');
// O login por senha substitui o redirecionamento do login antigo para a home.
html=html.replace("if (path === '/auth/cliente/login') { navigate('/', true); return; }",'');
// Rotas dos links enviados pelo serviço de contas já implantado, abertas também com sessão ativa.
html=html.replace("const routes = [",`const routes = [
 {pattern:'/auth/cliente/verificar/:token',anon:true,publicPage:true,render:p=>'<div class="view card stack" data-client-token data-kind="verificar" data-token="'+PU.escapeHtml(p.token)+'"></div>'},
 {pattern:'/auth/cliente/redefinir/:token',anon:true,publicPage:true,render:p=>'<div class="view card stack" data-client-token data-kind="redefinir" data-token="'+PU.escapeHtml(p.token)+'"></div>'},`);
html=html.replace('</body>','<script defer src="/qf-cliente-acesso.js?v=simples-20261027"></script><script defer src="/qf-feedback-72h.js"></script><script defer src="/qf-pedido-home.js?v=painel-cliente-20261112c"></script><script defer src="/qf-plantao-24h.js"></script></body>');
html=html.replace('function bindClientePedidos(content, user) {', 'function bindClientePedidos(content, user) { global.QFFeedback72?.mount(content, DB.requestsByCliente(user.id), user.id);');
html=html.replace('</body>','<script defer src="/qf-marketing-dedicado.js"></script></body>');
// A experiência opcional Quem Faz Foto fica isolada do formulário existente.
html=html.replace('</body>','<script defer src="/qf-foto.js?v=piloto-20261101"></script></body>');
// Mudança de URL evita reutilizar o JavaScript inválido que ficou no cache dos clientes.
// Versão das extensões do piloto simplificado; preserva os arquivos-fonte já revisados.
html=html.replace(/qf-comissao13\.js\?v=[^"']+/g,'qf-comissao13.js?v=direto-saque-20261029').replace(/qf-atendimento\.js\?v=[^"']+/g,'qf-atendimento.js?v=cep-bairro-20261205');
const adminPath=path.join(out,'admin.html');
let adminSource=fs.readFileSync(adminPath,'utf8');
adminSource=require('./prepare-admin-pedidos.cjs')(adminSource);
adminSource=require('./prepare-admin-organizacao.cjs')(adminSource);
adminSource=require('./prepare-admin-profissionais.cjs')(adminSource);
adminSource=adminSource.replace('</body>','<script defer src="/qf-admin-password-reset.js"></script></body>');
adminSource=adminSource.replace('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2','/vendor/supabase-2.117.2.js');
adminSource=adminSource.replace("const DB_KEY = 'quemfaz_db_v2';","const DB_KEY = 'quemfaz_admin_db_v2';").replace("const SESSION_KEY = 'quemfaz_session_v2';","const SESSION_KEY = 'quemfaz_admin_session_v2';");
adminSource=adminSource.replace('</head>','<link rel="stylesheet" href="/qf-admin-layout.css?v=20261125-botoes"></head>');
adminSource=adminSource.replace('auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },',"auth: { storageKey: 'qf-admin-auth-v1', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },");
adminSource=adminSource.replace('return !!(res.data && res.data.session);',`if (!(res.data && res.data.session)) return false;
    const verified=await client.rpc('qf_admin_config_anuncios');
    return !verified.error;`);
fs.writeFileSync(adminPath,adminSource);
fs.writeFileSync(adminPath,fs.readFileSync(adminPath,'utf8').replace(/qf-comissao13\.js\?v=[^"']+/g,'qf-comissao13.js?v=direto-saque-20261029'));
// Rotas e abas administrativas instaladas antes da inicialização do roteador.
let adminHtml=fs.readFileSync(adminPath,'utf8');
// Integra os módulos ao mesmo administrativo, seguindo a montagem já usada pelo projeto.
const mdFinanceRoute="    { pattern: '/admin/financeiro', role: 'admin', title: 'Financeiro e Pix', render: function () { return '<div class=\"view\"></div>'; } },";
const mdFinanceMenu="    { id: 'financeiro', label: 'Financeiro e Pix', icon: 'wallet', route: '/admin/financeiro' },";
if(!adminHtml.includes(mdFinanceRoute)||!adminHtml.includes(mdFinanceMenu))throw Error('Integração do administrativo não encontrada');
adminHtml=adminHtml.replace(mdFinanceRoute,mdFinanceRoute+"\n    { pattern: '/admin/marketing-dedicado', role: 'admin', title: 'Marketing Dedicado', render: function () { return '<div class=\"view\"></div>'; } },");
adminHtml=adminHtml.replace(mdFinanceMenu,mdFinanceMenu+"\n    { id: 'marketing-dedicado', label: 'Marketing Dedicado', icon: 'megaphone', route: '/admin/marketing-dedicado' },");
adminHtml=adminHtml.replace('</body>','<script src="qf-pix-financeiro.js"></script><script src="qf-marketing-dedicado.js"></script></body>');
adminHtml=adminHtml.replace(/<script src="qf-comissao13\.js[^"']*"><\/script>/g,'');
adminHtml=adminHtml.replace('<script>\n/* QuemFaz — casca do app, roteador por hash e navegação. */','<script src="qf-comissao13.js?v=direto-saque-20261029"></script><script src="qf-admin-espelho.js?v=profissionais20261023"></script>\n<script>\n/* QuemFaz — casca do app, roteador por hash e navegação. */');
const routeMarker="    { pattern: '/admin/dashboard', role: 'admin', tab: 'dashboard'";
if(!adminHtml.includes(routeMarker))throw Error('Rota administrativa ausente');
adminHtml=adminHtml.replace(routeMarker,"    { pattern: '/admin/espelho-profissionais', role: 'admin', title: 'Espelho dos profissionais', render: Screens.adminEspelhoRender },\n    { pattern: '/admin/espelho-profissionais/:id', role: 'admin', title: 'Tela do profissional', back: '/admin/espelho-profissionais', render: Screens.adminEspelhoDetalheRender },\n"+routeMarker);
const menuMarker="    { section: 'Pedidos' },";
adminHtml=adminHtml.replace(menuMarker,menuMarker+"\n    { id: 'espelho', label: 'Espelho dos profissionais', icon: 'smartphone', route: '/admin/espelho-profissionais', also: ['/admin/espelho-profissionais/:id'] },\n    { id: 'comissao13', label: 'Comissões de 13%', icon: 'unlock', route: '/admin/comissao13' },");
adminHtml=adminHtml.replace('2026-10-12-cache-fix','2026-10-23-admin-claro').replace('qf_admin_reload_20261012','qf_admin_reload_20261023_claro');
adminHtml=adminHtml.replace(/qf-admin-valor\.js\?v=[^"']+/g,'qf-admin-valor.js?v=divisao87-20261026');
fs.writeFileSync(adminPath,adminHtml);
// Favicon tradicional para Google e navegadores, sem alterar a interface.
require('./generate-favicon.cjs');
// O PNG é o favicon declarado; /favicon.ico continua disponível para clientes legados.
const headEnd=html.indexOf('</head>');
if (headEnd<0) throw Error('Fechamento head ausente');
const head=html.slice(0,headEnd);
const tail=html.slice(headEnd);
const iconLinks=/<link\b[^>]*\brel\s*=\s*(?:"(?:shortcut )?icon"|'(?:shortcut )?icon')[^>]*>/gi;
const favicon='<link rel="icon" type="image/png" sizes="48x48" href="/favicon.png">';
let hasFavicon=false;
const cleanHead=head.replace(iconLinks,()=>{
  if (hasFavicon) return '';
  hasFavicon=true;
  return favicon;
});
html=cleanHead+(hasFavicon?'':favicon+'\n')+tail;
for (const file of ['favicon.ico','favicon.png']) {
  if (!fs.existsSync(path.join(out,file))) throw Error('Favicon ausente no dist: '+file);
}
// Mantém o link visível no HTML inicial e na home renderizada pelo aplicativo.
const homeTrust = '        \'</section>\' +\n        \'<ul class="qf-approved-trust">';
if (!html.includes(homeTrust)) throw Error('Bloco de serviços da home não encontrado');
html=html.replace(homeTrust,
 `          '<p class="qf-plantao-exemplos">Ficou sem energia só em casa? O carro quebrou de madrugada? Estourou um cano? <a href="/servicos/chamado-urgente-24h/">Como funciona o Chamado Urgente 24h</a></p>' +
` + homeTrust);
const version=/const APP_VERSION = '([^']+)'/.exec(html)[1];
const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const main=inline.find(m=>m[1].includes('biblioteca de ícones'));
const shell=inline.find(m=>m[1].includes('const QF_BRAND_MARK ='));
if (!main || !shell) throw Error('Blocos do aplicativo não encontrados');
const assets=[];
for (const [kind,script] of [['main',main],['shell',shell]]) {
  let source=script[1];
  if(kind==='main')source=source.replace('function requestFromCloud(row, professionalId) {','global.QFRequestFromCloud=requestFromCloud; global.QFQuoteFromCloud=quoteFromCloud; function requestFromCloud(row, professionalId) {');
  if(kind==='main')source=source.replace('function renderConversationCards(rows, req) {','global.QFConversationCards=renderConversationCards; function renderConversationCards(rows, req) {');
  if (kind==='shell') {
    const ext=fs.readFileSync(path.join(__dirname,'qf-other-jobs-extension.js'),'utf8');
    const routeAnchor='  const routes = [';
    const existingRoute="    { pattern: '/profissional/servicos/disponiveis', role: 'profissional', tab: 'servicos', title: 'Serviços disponíveis', render: Screens.profServicosDisponiveisRender },";
    if (!source.includes(routeAnchor) || !source.includes(existingRoute)) throw Error('Rota de servicos do profissional nao encontrada');
    source=source.replace(routeAnchor,ext+'\n'+routeAnchor);
    source=source.replace(existingRoute,existingRoute+"\n    { pattern: '/profissional/outros-pedidos', role: 'profissional', tab: 'servicos', title: 'Pedidos para você', render: Screens.profOutrosPedidosRender },");
  }
  const code=esbuild.transformSync(source,{loader:'js',minify:true,keepNames:true,charset:'utf8',target:'es2020',legalComments:'inline'}).code;
  const hash=createHash('sha256').update(code).digest('hex').slice(0,12);
  const filename='app-'+kind+'-'+version+'-'+hash+'.js';
  new vm.Script(code,{filename});
  fs.writeFileSync(path.join(out,filename),code);
  html=html.replace(script[0],'<script defer src="'+filename+'"></script>');
  assets.push('./'+filename);
}
// Downloads do SDK e dos scripts do app acontecem juntos; a ordem de execução continua preservada.
html=html.replace(/<script src="([^"]+)"/g,'<script defer src="$1"');
html=html.replace(/<link rel="preload" as="image" href="([^"]+)" fetchpriority="high">/,(_,url)=>'<script>if(!location.hash||location.hash==="#/"){var qfHeroPreload=document.createElement("link");qfHeroPreload.rel="preload";qfHeroPreload.as="image";qfHeroPreload.href='+JSON.stringify(url)+';qfHeroPreload.fetchPriority="high";document.head.appendChild(qfHeroPreload);}</script>');
html=html.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g,(_,attrs,css)=>{
  const code=esbuild.transformSync(css,{loader:'css',minify:true}).code;
  // A folha principal era repetida em cada navegação no HTML sem cache.
  // Mantém a mesma posição na cascata e os estilos identificados no documento.
  if (!attrs.trim() && Buffer.byteLength(code)>65536) {
    const hash=createHash('sha256').update(code).digest('hex').slice(0,12);
    const filename='app-style-'+version+'-'+hash+'.css';
    fs.writeFileSync(path.join(out,filename),code);
    assets.push('./'+filename);
    return '<link rel="stylesheet" href="'+filename+'">';
  }
  return '<style'+attrs+'>'+code+'</style>';
});
// Aplicativo oficial publicado na Google Play: manter os selos da home visiveis.
// Corrigir o destino somente dos selos da Play Store, sem mudar os demais links do site.
const qfPlayStoreUrl = 'https://play.google.com/store/apps/details?id=br.app.quemfaz';
const qfPlayStoreLinkFix = `<script>
(function(){
  var playStoreUrl = ${JSON.stringify(qfPlayStoreUrl)};
  function atualizarSelosPlayStore(){
    document.querySelectorAll('a.qf-play-badge').forEach(function(a){
      a.href = playStoreUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.removeAttribute('aria-disabled');
      a.setAttribute('aria-label', 'Baixar QuemFaz na Google Play');
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', atualizarSelosPlayStore);
  else atualizarSelosPlayStore();
  document.addEventListener('click', function(event){
    var badge = event.target.closest && event.target.closest('a.qf-play-badge');
    if(badge) badge.href = playStoreUrl;
  }, true);
})();
</script>`;
html=html.replace('</body>',qfPlayStoreLinkFix+'</body>');


// A abertura normal do app/PWA começa pela vitrine (segunda tela), mesmo com a sessão salva.
// Preserva links profundos de pedidos, chats, orçamentos, cadastro e pagamentos.
const landingOnAppOpen = `<script>
(function(){
 try {
   var inApp = new URLSearchParams(location.search).get('app') === '1' ||
     (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ||
     navigator.standalone === true;
   if(!inApp) return;
   var normalTab = /^#\\/(?:profissional\\/(?:home|servicos(?:\\/disponiveis)?|avisos|configuracoes|perfil)|cliente\\/(?:home|pedidos|avisos|perfil))$/.test(location.hash);
   if(normalTab) history.replaceState(null,'',location.pathname+location.search+'#/');
 } catch(_) {}
})();
</script>`;
html=html.replace('</head>',landingOnAppOpen+'</head>');

// A home já mostra o conteúdo aprovado enquanto os scripts chegam. Não é uma tela de espera.
const iconStart=main[1].indexOf('(function (global) {');
const iconEnd=main[1].indexOf('})(window);',iconStart)+'})(window);'.length;
const scope={window:{},Screens:{},DB:{categories:()=>[]}};
vm.createContext(scope);vm.runInContext(main[1].slice(iconStart,iconEnd),scope);
scope.icon=scope.window.icon;scope.global=scope.window;
scope.window.QFApp={VERSION:version,topInstallHtml:()=>'<span class="qf-top-slot" data-top-install></span>'};
const brand=/const QF_BRAND_MARK = global.QF_BRAND_MARK = ([^\n]+);/.exec(shell[1]);
if (brand) scope.window.QF_BRAND_MARK=vm.runInNewContext(brand[1]);
const landingStart=main[1].indexOf('  Screens.landing = function () {');
const landingEnd=main[1].indexOf('  function roleCard(',landingStart);
vm.runInContext(main[1].slice(landingStart,landingEnd),scope);
const opening=html.indexOf('<div id="app-shell">'),closing=html.indexOf('<script defer src="app-main-',opening);
const placeholder=html.slice(opening,closing);
// Evita exibir o formulário legado antes do formulário atual assumir a home.
const landingRaw=scope.Screens.landing();
const oldForm=/(<form\b[^>]*\bdata-landing-service-form\b[^>]*>)[\s\S]*?(<\/form>)/i;
if(!oldForm.test(landingRaw))throw Error('Formulário pré-renderizado não encontrado');
const landingClean=landingRaw.replace(oldForm,(_full,open,close)=>open+close);
const landing='<div id="app-shell" data-route="inicio" data-role="anon" data-qf-prerender="home"><main id="app-content">'+landingClean+'</main></div>';
const early=`(function(w){
  var saved='',fields={},pending=null,loading=${JSON.stringify(placeholder)},ready=false;
  var early=w.QFEarly={capture:function(){if(ready)return;var x=document.querySelector('[data-landing-service-search]');if(x)saved=x.value;['data-landing-location','data-landing-neighborhood'].forEach(function(k){var el=document.querySelector('['+k+']');if(el)fields[k]=el.value;});},restore:function(content){if(ready)return;var x=content.querySelector('[data-landing-service-search],#home-problem');Object.keys(fields).forEach(function(k){var el=content.querySelector('['+k+']');if(el)el.value=fields[k];});if(x&&saved){x.value=saved;x.dispatchEvent(new Event('input',{bubbles:true}));}},finish:function(){ready=true;if(pending){var e=document.querySelector(pending);pending=null;if(e){if(e.tagName==='FORM')e.requestSubmit();else e.click();}}}};
  if(location.hash&&location.hash!=='#/')document.getElementById('app-shell').outerHTML=loading;
  document.addEventListener('submit',function(e){if(ready)return;if(!e.target.matches('[data-landing-service-form]'))return;e.preventDefault();early.capture();w.QFHomeDraft={service:(saved||'').trim()};pending='[data-home-problem]';},true);
  document.addEventListener('click',function(e){if(ready)return;var b=e.target.closest('[data-nav],[data-action],[data-support-open],[data-landing-cat],[data-desk-go],[data-home-services]');if(!b)return;e.preventDefault();early.capture();var nav=b.getAttribute('data-nav');if(nav){location.hash='#'+nav;document.getElementById('app-shell').outerHTML=loading;return;}var attrs=['data-landing-cat','data-desk-go','data-action','data-home-services','data-support-open'];var attr=attrs.find(function(key){return b.hasAttribute(key);});if(attr){var value=b.getAttribute(attr);pending=value?'['+attr+'="'+CSS.escape(value)+'"]':'['+attr+']';}},true);
})(window);`;
new vm.Script(early);
html=html.slice(0,opening)+landing+'<script>'+early+'</script>\n'+html.slice(closing);
// Valida CEP digitado no campo de cidade antes do envio do cliente.
html=html.replace('</body>','<script src="/qf-city-cep-resolver.js"></script></body>');
// Mostra claramente saldo sem vencimento e créditos de plano com validade.
html=html.replace('</body>','<script defer src="/qf-wallet-balance-rules.js?v=20261014"></script></body>');
// Relogio da validade do bonus, consultando o valor promocional no Supabase.
html=html.replace('</body>','<script defer src="/qf-bonus-clock.js?v=20261014"></script></body>');
// Monitoramento de como o profissional acessa (app Android, PWA ou navegador). So grava com sessao de profissional.
html=html.replace('</body>','<script defer src="/qf-acesso-profissional.js?v=20261121-menu"></script></body>');
fs.copyFileSync(path.join(__dirname,'qf-seo-consent-widget.js'),path.join(out,'qf-seo-consent-widget.js'));
// Consentimento opcional: telas de cadastro e perfil profissional, sem bloquear fluxos existentes.
html=html.replace('</body>','<script defer src="/qf-seo-consent-widget.js"></script></body>');
// PDF e QR são carregados somente nas telas que usam essas funções.
const toolsAssets = {};
for (const kind of ['qr','pdf']) {
 const code = esbuild.buildSync({
  entryPoints: [path.join(__dirname, 'qf-tools-' + kind + '.js')],
  bundle: true, format: 'esm', minify: true, target: 'es2020', write: false, legalComments: 'inline', loader: { '.png': 'binary' }
 }).outputFiles[0].text;
 const hash = createHash('sha256').update(code).digest('hex').slice(0,12);
 const name = 'qf-tools-' + kind + '-' + hash + '.js';
 fs.writeFileSync(path.join(out,name),code);
 toolsAssets[kind] = '/' + name;
}
html = html.replace('<script defer src="/qf-ferramentas.js"></script>',
 '<script>window.QFToolsAssets=' + JSON.stringify(toolsAssets) + '</script><script defer src="/qf-ferramentas.js"></script>');
// Versionar pelos bytes finais impede URLs antigas e valida que o build preservou as fontes.
function versionLocalAssets(doc){return doc.replace(/(src|href)="([^"?#]+\.(?:js|css))(?:\?[^"#]*)?"/g,(all,attr,url)=>{
 if(/^(?:https?:)?\/\//.test(url)||/^(?:app-|vendor\/)/.test(url))return all;
 const file=path.join(out,url.replace(/^\//,''));if(!fs.existsSync(file))return all;
 const hash=createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,12);
 return attr+'="'+url+'?v='+hash+'"';
});}
for(const name of ['qf-livre.js','qf-admin-cadastro-pago.js','qf-comissao13.js','qf-pedido-home.js']){
 if(!fs.readFileSync(path.join(root,name)).equals(fs.readFileSync(path.join(out,name))))throw Error('Build substituiu fonte atual: '+name);
}
html=versionLocalAssets(html);
fs.writeFileSync(adminPath,versionLocalAssets(fs.readFileSync(adminPath,'utf8')));
fs.writeFileSync(path.join(out,'index.html'),html);
// Mesmo HTML/CSS e renderizador do site público; a prévia só aceita dados do painel na mesma origem.
fs.writeFileSync(path.join(out,'espelho-cliente.html'),html.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>').replace('</body>','<script src="/qf-admin-mirror-frame.js?v=20261023"></script></body>'));

fs.writeFileSync(path.join(out,'espelho-profissional.html'),html.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>').replace('</body>','<script src="/qf-admin-prof-mirror-frame.js?v=20261023"></script></body>'));
let sw=fs.readFileSync(path.join(out,'sw.js'),'utf8');
sw=sw.replace("const CACHE = 'quemfaz-' + SW_VERSION;","const CACHE = 'quemfaz-' + SW_VERSION + '-mobile-nav-20261029';");
sw=sw.replace('const CORE = [','const CORE = ['+assets.map(x=>JSON.stringify(x)).join(',')+',');
fs.writeFileSync(path.join(out,'sw.js'),sw);
console.log('Publicação '+version+': HTML '+Buffer.byteLength(html)+' bytes; scripts deferidos e home pronta antes do SDK.');

// Gera páginas SEO sem alterar a home principal.
require('./generate-seo-pages.cjs');

require('./generate-seo-extra.cjs');

// Falha o build se o sitemap gerado tiver URLs malformadas ou duplicadas.
require('./generate-seo-sp.cjs');
require('./improve-local-pages.cjs');
require('./repair-seo-leads.cjs');
require('./seo-hub-icons.cjs');
// V11.96: guias do ABC, consolidação de páginas finas e passagem de UTM/gclid/msclkid.
require('./seo-abc.cjs');
require('./seo-index-links.cjs');
// Endereços antigos de divulgação profissional abrem o cadastro.
require('./seo-direct-entry.cjs');



// Páginas de serviço com formulário integrado e cobertura real (issue #205).
require('./seo-servicos-205.cjs');
// Conteúdo editorial da auditoria Semrush (mantém formulários e regras existentes).
require('./seo-semrush-20261109.cjs');
// Melhorias pontuais para consultas locais que já têm impressões no Search Console.
require('./seo-search-console-prioridades.cjs');
// Links visíveis no catálogo para páginas locais com cobertura e indexação liberada.
require('./seo-discovery-prioridades.cjs');
// Páginas prioritárias; valida URL, canonical, sitemap e formulário.
require('./seo-prioridades-10-20261111.cjs');
// Reforço editorial posterior aos geradores; impede perda no próximo build.
require('./seo-organico-20261113.cjs');
// Liga consultas locais com impressões reais a serviços relacionados indexáveis.
require('./seo-demanda-local-20261114.cjs');
// SEO local de higienização com cobertura confirmada e formulário preservado.
require('./seo-higienizacao-local-20261114.cjs');
require('./seo-bing-descriptions-20261119.cjs');
// Aplica a seleção de indexação ao HTML, ao manifesto e ao sitemap final.
require('./seo-tecnico-final.cjs');
// Confira somente depois de todas as gerações e reescritas de SEO.
require('./seo-ai-discovery.cjs');
require('./seo-organic-stage2.cjs');
require('./check-sitemap.cjs');
