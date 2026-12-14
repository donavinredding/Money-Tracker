const assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite');
const fs=require('node:fs');
(async()=>{
 const db=new PGlite();
 const A='00000000-0000-0000-0000-000000000001',B='00000000-0000-0000-0000-000000000002';
 const first='00000000-0000-0000-0000-000000000100',next='00000000-0000-0000-0000-000000000101';
 const table='public.money_tracker_backups';
 const token=(id,isAnonymous=false)=>JSON.stringify({sub:id,is_anonymous:isAnonymous});
 const insert=(id)=>`insert into ${table}(user_id,revision,salt,iv,ciphertext) values ('${id}','${first}','AAAAAAAAAAAAAAAAAAAAAA==','AAAAAAAAAAAAAAAA','AAAAAAAAAAAAAAAAAAAAAA==')`;
 try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key); insert into auth.users values ('${A}'),('${B}');
    grant usage on schema auth to anon,authenticated;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;`);
  await db.exec(fs.readFileSync('supabase/money_tracker_backups.sql','utf8'));
  await db.exec('set role anon');
  await assert.rejects(db.query('select * from '+table),/permission denied/);
  await db.exec(`reset role; set role authenticated; set request.jwt.claims='${token(A)}'`);
  await db.query(insert(A));
  assert.equal((await db.query('select user_id from '+table)).rows[0].user_id,A);
  await assert.rejects(db.query(insert(B)),/row-level security/);
  await assert.rejects(db.query(`update ${table} set user_id='${B}'`),/permission denied/);
  assert.equal((await db.query(`update ${table} set revision='${next}' where revision='${first}' returning revision`)).rows[0].revision,next);
  assert.equal((await db.query(`update ${table} set revision='${next}' where revision='${first}' returning revision`)).rows.length,0);
  await db.exec(`set request.jwt.claims='${token(B)}'`);
  assert.equal((await db.query('select * from '+table)).rows.length,0);
  assert.equal((await db.query(`update ${table} set revision='${first}' where user_id='${A}' returning revision`)).rows.length,0);
  await db.query(insert(B));
  assert.equal((await db.query('select user_id from '+table)).rows[0].user_id,B);
  await db.exec(`set request.jwt.claims='${token(A,true)}'`);
  assert.equal((await db.query('select * from '+table)).rows.length,0);
  await assert.rejects(db.query(insert(A)),/row-level security/);
  console.log('Passed: role grants, own-row insert/update, stale revision, cross-user isolation, anonymous denial.');
 }finally{await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
