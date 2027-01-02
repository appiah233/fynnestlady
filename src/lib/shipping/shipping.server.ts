import "server-only";
import { auth } from "@clerk/nextjs/server";
import { Pool, type PoolClient } from "pg";
import { X509Certificate } from "node:crypto";
import { getAdminSession } from "@/lib/auth/admin.server";
import { shippingTestEnabled, type ShippingAdminData, type ShippingOption, type Tracking } from "./contracts";

export class ShippingUnavailable extends Error {}
export function shippingEnabled() {
  return shippingTestEnabled(process.env) && Boolean(process.env.CLERK_SECRET_KEY?.startsWith("sk_test_"));
}
type Scope = "admin"|"reader";
const pools:Partial<Record<Scope,Pool>> = {};
function database(scope:Scope):Pool {
  if(!shippingEnabled())throw new ShippingUnavailable();
  if(pools[scope]) return pools[scope];
  const input=scope==="admin"?process.env.SHIPPING_ADMIN_DATABASE_URL:process.env.SHIPPING_READER_DATABASE_URL;
  if(!input)throw new ShippingUnavailable();
  const url=new URL(input);
  if(!["postgres:","postgresql:"].includes(url.protocol)||!url.username||!url.password||!url.hostname||url.pathname.length<2)throw new ShippingUnavailable();
  const ca=process.env.SHIPPING_DATABASE_CA_PEM?.trim();
  if(ca)new X509Certificate(ca);
  const pool=new Pool({host:url.hostname,port:url.port?Number(url.port):5432,
    user:decodeURIComponent(url.username),password:decodeURIComponent(url.password),database:decodeURIComponent(url.pathname.slice(1)),
    ssl:{rejectUnauthorized:true,...(ca?{ca}:{})},max:2,connectionTimeoutMillis:4000,idleTimeoutMillis:10000});
  pool.on("error",()=>{});
  pools[scope]=pool;
  return pool;
}
async function withDb<T>(scope:Scope,work:(client:PoolClient)=>Promise<T>):Promise<T> {
  const client=await database(scope).connect();
  try {
    await client.query("begin");
    await client.query("set local statement_timeout='5000ms'");
    await client.query("set local lock_timeout='3000ms'");
    const role=scope==="admin"?"fynnest_shipping_admin":"fynnest_shipping_reader";
    const check=await client.query<{allowed:boolean}>(`select not(r.rolsuper or r.rolbypassrls or r.rolcreaterole or r.rolcreatedb or r.rolreplication)
      and pg_has_role(current_user,$1,'USAGE')
      and not has_table_privilege('public.orders','INSERT,UPDATE,DELETE,TRUNCATE')
      and not has_table_privilege('private.shipping_test_gate','INSERT,UPDATE,DELETE,TRUNCATE')
      and ($1='fynnest_shipping_admin' or not pg_has_role(current_user,'fynnest_shipping_admin','USAGE')) as allowed
      from pg_roles r where r.rolname=current_user`,[role]);
    if(check.rows[0]?.allowed!==true)throw new ShippingUnavailable();
    const result=await work(client);
    await client.query("commit");
    return result;
  }catch(error){await client.query("rollback").catch(()=>{});throw error;}
  finally{client.release();}
}
async function result<T>(scope:Scope,statement:string,params:unknown[]=[]):Promise<T> {
  return withDb(scope,async client=>(await client.query<{value:T}>(statement,params)).rows[0]?.value as T);
}
export async function shippingAdmin() {
  if(!shippingEnabled()) return null;
  const session=await getAdminSession();
  return session.authorized&&session.mode==="clerk"?session:null;
}
export async function shippingCustomer() {
  if(!shippingEnabled())return null;
  try{return (await auth({acceptsToken:"session_token"})).userId??null;}catch{return null;}
}
export const adminShippingList=()=>result<ShippingAdminData>("admin","select private.shipping_admin_list_test() as value");
export const shippingOptions=(country:string,region:string)=>result<ShippingOption[]>("reader","select private.shipping_options_test($1,$2) as value",[country,region]);
export const customerTracking=(subject:string,orderId:string)=>result<Tracking|null>("reader","select private.shipping_customer_tracking_test($1,$2::uuid) as value",[subject,orderId]);
export const adminTracking=(orderId:string)=>result<Tracking|null>("admin","select private.shipping_tracking_projection_test($1::uuid) as value",[orderId]);
export async function saveProvider(actor:string,body:{id:string|null;name:string;scope:string;capability:string;carrier:string;active:boolean}) {
  return result<string>("admin","select private.shipping_save_provider_test($1,$2::uuid,$3,$4,$5,$6,$7) as value",[actor,body.id,body.name,body.scope,body.capability,body.carrier,body.active]);
}
export async function saveRate(actor:string,body:{providerId:string;country:string;region:string;feeMinor:number;active:boolean}) {
  return result<void>("admin","select private.shipping_save_rate_test($1,$2::uuid,$3,$4,$5,$6) as value",[actor,body.providerId,body.country,body.region,body.feeMinor,body.active]);
}
export async function assignShipment(actor:string,body:{orderId:string;providerId:string;reference:string}) {
  return result<void>("admin","select private.shipping_assign_test($1,$2::uuid,$3::uuid,$4) as value",[actor,body.orderId,body.providerId,body.reference]);
}
export async function addShippingEvent(actor:string,body:{orderId:string;status:string}) {
  return result<void>("admin","select private.shipping_add_event_test($1,$2::uuid,$3) as value",[actor,body.orderId,body.status]);
}
