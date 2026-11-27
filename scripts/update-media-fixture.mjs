import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {client,rpc,sql,cfg,admin} from './beta-final-local.mjs';
export {sql,admin};export const config=cfg;
export const call=(c,action,payload)=>rpc(c,'fc_social',{action,payload});
export async function setup(){
 const f=JSON.parse(readFileSync('output/growth-local/private/browser-fixture.json')),clients={},users={},people={};
 for(const [alias,name] of [['emma','owner'],['david','reviewer'],['outsider','other']]){
  const account=f.accounts[name],c=client();assert.ifError((await c.auth.signInWithPassword({email:account.email,password:f.password})).error);clients[alias]=c;users[alias]=account.id;
  let person=sql(`select person_id from familyconnect.person_accounts where user_id='${account.id}' limit 1`);
  if(!person){person=randomUUID();sql(`insert into familyconnect.people(id,network_id,first_name,last_name,age_class) values('${person}','${f.network}','Photo','Reviewer','adult');insert into familyconnect.person_accounts(person_id,user_id) values('${person}','${account.id}');`)}people[alias]=person;
 }
 return {clients,users,people,network:f.network};
}
