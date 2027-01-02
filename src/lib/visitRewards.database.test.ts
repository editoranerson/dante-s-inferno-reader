import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
const uid = '00000000-0000-4000-8000-000000000010';
const other = '00000000-0000-4000-8000-000000000011';
const cid = '00000000-0000-4000-8000-000000000001';
let db: PGlite;
beforeAll(async () => {
 db = new PGlite();
 await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
 CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT current_setting('test.role',true) $$;
 CREATE TABLE public.profiles(id uuid PRIMARY KEY,points integer DEFAULT 0);
 CREATE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
 INSERT INTO profiles(id) VALUES ('${uid}'),('${other}'); SET test.role='service_role';`);
 for (const name of ['20270101021812_3ad3c2eb-6a6c-4a91-aa18-97dd2137f37c.sql','20270101021855_d0e7dfe1-43fd-4160-987b-563ce74574f8.sql','20270101021959_30d32b64-6adc-4184-b932-de09fde9ae6a.sql']) await db.exec(readFileSync(`supabase/migrations/${name}`, 'utf8'));
}, 30000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => {
 await db.exec(`DELETE FROM visit_reward_visits; DELETE FROM visit_reward_campaigns; UPDATE profiles SET points=0;
 INSERT INTO visit_reward_campaigns(id,title,destination_url,reward_dantes,min_seconds,recurrence_hours,max_per_user,max_total,advertiser_authorized,active)
 VALUES('${cid}','Parceiro','https://example.com',5,15,24,2,3,true,true); SET test.role='service_role';`);
});
async function rpc(name: 'begin_reward_visit' | 'claim_reward_visit', id: string, user = uid) {
 const result = await db.query<{ result: { ok: boolean; error?: string; visit?: { id: string }; reward_dantes?: number; already_claimed?: boolean } }>(`SELECT public.${name}($1::uuid,$2::uuid) AS result`, [id, user]); return result.rows[0]!.result;
}
async function ready() {
 const result = await rpc('begin_reward_visit', cid); const id = result.visit!.id;
 await db.query(`UPDATE visit_reward_visits SET eligible_at=now()-interval '1 second' WHERE id=$1`, [id]); return id;
}
describe('entrega atômica real das migrations', () => {
 it('não entrega antes do prazo do servidor', async () => { const r = await rpc('begin_reward_visit',cid); expect(await rpc('claim_reward_visit',r.visit!.id)).toMatchObject({ok:false,error:'too_early'}); });
 it('reutiliza visita pendente ao abrir de novo', async () => { const a=await rpc('begin_reward_visit',cid); const b=await rpc('begin_reward_visit',cid); expect(b.visit?.id).toBe(a.visit?.id); });
 it('credita 5 Dantes uma única vez', async () => { const id=await ready(); expect(await rpc('claim_reward_visit',id)).toMatchObject({ok:true,reward_dantes:5,already_claimed:false}); expect(await rpc('claim_reward_visit',id)).toMatchObject({ok:true,already_claimed:true}); const r=await db.query<{points:number}>('SELECT points FROM profiles WHERE id=$1',[uid]); expect(r.rows[0]?.points).toBe(5); });
 it('impede acessar a visita de outra pessoa', async () => { const id=await ready(); expect(await rpc('claim_reward_visit',id,other)).toMatchObject({ok:false,error:'not_found'}); });
 it('aplica a recorrência também no servidor', async () => { const id=await ready(); await rpc('claim_reward_visit',id); expect(await rpc('begin_reward_visit',cid)).toMatchObject({ok:false,error:'cooldown'}); });
 it('não paga campanha pausada após iniciar', async () => { const id=await ready(); await db.exec('UPDATE visit_reward_campaigns SET active=false'); expect(await rpc('claim_reward_visit',id)).toMatchObject({ok:false,error:'inactive'}); });
 it('não paga visita expirada', async () => { const id=await ready(); await db.query(`UPDATE visit_reward_visits SET expires_at=now()-interval '1 second' WHERE id=$1`,[id]); expect(await rpc('claim_reward_visit',id)).toMatchObject({ok:false,error:'expired'}); });
 it('mantém a recompensa da visita iniciada', async () => { const id=await ready(); await db.exec('UPDATE visit_reward_campaigns SET reward_dantes=100'); expect(await rpc('claim_reward_visit',id)).toMatchObject({ok:true,reward_dantes:5}); });
 it('respeita o limite total entre pessoas', async () => { await db.exec('UPDATE visit_reward_campaigns SET max_total=1'); const id=await ready(); const b=await rpc('begin_reward_visit',cid,other); await db.query(`UPDATE visit_reward_visits SET eligible_at=now()-interval '1 second' WHERE id=$1`,[b.visit!.id]); await rpc('claim_reward_visit',id); expect(await rpc('claim_reward_visit',b.visit!.id,other)).toMatchObject({ok:false,error:'limit'}); });
 it('respeita o limite pessoal após a recorrência', async () => { await db.exec('UPDATE visit_reward_campaigns SET max_per_user=1'); const id=await ready(); await rpc('claim_reward_visit',id); await db.exec(`UPDATE visit_reward_visits SET claimed_at=now()-interval '25 hours'`); expect(await rpc('begin_reward_visit',cid)).toMatchObject({ok:false,error:'limit'}); });
 it('nega funções de entrega ao navegador', async () => { const r=await db.query<{ permitted: boolean }>(`SELECT has_function_privilege('authenticated','public.claim_reward_visit(uuid,uuid)','EXECUTE') AS permitted`); expect(r.rows[0]?.permitted).toBe(false); });
 it('exige o papel do servidor dentro da função', async () => { await db.exec(`SET test.role='authenticated'`); await expect(rpc('begin_reward_visit',cid)).rejects.toThrow('Operação exclusiva do servidor'); });
});
