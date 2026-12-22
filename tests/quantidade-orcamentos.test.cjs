const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {answers,db,as,pub}=require('./helpers/atendimento-db.cjs');
const sql=n=>fs.readFileSync('supabase/migrations/'+n,'utf8');

test('pedido tradicional respeita a quantidade de orçamentos escolhida',async()=>{
 const d=await db();try{
  await d.exec('reset role');
  await d.exec('alter table public.qf_chamados add column if not exists valor_oferecido_centavos integer');
  await d.exec(sql('20261022142812_garante_por_orcamento.sql'));
  await d.exec(sql('20261222120000_respeitar_quantidade_orcamentos.sql'));
  await as(d,1);
  const base={tipo:'garante',orcamento_centavos:null,orcamento_faixa:'avaliacao'};
  const r=await pub(d,answers({...base,max_orcamentos:'2'}));
  assert.equal(r.max_orcamentos,2);
  assert.equal((await pub(d,answers({...base,chave:'00000000-0000-4000-8000-000000000777',detalhes:'Montar um armário de cozinha'}))).max_orcamentos,4);
 }finally{await d.close();}
});
