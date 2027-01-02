import { NextResponse } from "next/server";
import { shippingEnabled, shippingAdmin, adminShippingList, adminTracking, saveProvider, saveRate, assignShipment, addShippingEvent } from "@/lib/shipping/shipping.server";
import { normalizeDestination, sameShippingOrigin, SHIPPING_UUID, TRACKING_REFERENCE, SHIPMENT_STATUSES, validFeeMinor } from "@/lib/shipping/contracts";
export const dynamic="force-dynamic";
const respond=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const unavailable=()=>respond({error:"Shipping test environment unavailable."},503);
const invalid=()=>respond({error:"Invalid shipping details."},400);
const uuid=(value:unknown):value is string=>typeof value==="string"&&SHIPPING_UUID.test(value);
const textValue=(value:unknown):value is string=>typeof value==="string"&&value.trim().length>0&&value.trim().length<=100;
export async function GET(request:Request){
  if(!shippingEnabled())return unavailable();
  const session=await shippingAdmin();
  if(!session)return respond({error:"Admin access required."},403);
  try{
    const order=new URL(request.url).searchParams.get("orderId");
    if(order!==null){if(!uuid(order))return invalid();const tracking=await adminTracking(order);return tracking?respond({tracking}):respond({error:"Tracking unavailable."},404);}
    return respond(await adminShippingList());
  }catch{return unavailable();}
}
export async function POST(request:Request){
  if(!shippingEnabled())return unavailable();
  const session=await shippingAdmin();
  if(!session)return respond({error:"Admin access required."},403);
  if(!sameShippingOrigin(request))return respond({error:"Cross-origin request denied."},403);
  let body:Record<string,unknown>;
  try{const parsed:unknown=await request.json();if(typeof parsed!=="object"||!parsed||Array.isArray(parsed))return invalid();body=parsed as Record<string,unknown>;}catch{return invalid();}
  try{
    switch(body.action){
      case "provider":{
        if(!(body.id===null||uuid(body.id))||!textValue(body.name)||typeof body.scope!=="string"||!["local","international","both"].includes(body.scope)
          ||typeof body.carrier!=="string"||!["custom","dhl","fedex"].includes(body.carrier)||typeof body.capability!=="string"
          ||!["manual","carrier_live_pending"].includes(body.capability)||typeof body.active!=="boolean")return invalid();
        const id=await saveProvider(session.userId,{id:body.id,name:body.name.trim(),scope:body.scope,carrier:body.carrier,capability:body.capability,active:body.active});
        return respond({id});
      }
      case "rate":{
        const dest=normalizeDestination(body.country,body.region);
        if(!uuid(body.providerId)||!dest||!validFeeMinor(body.feeMinor)||typeof body.active!=="boolean")return invalid();
        await saveRate(session.userId,{...dest,providerId:body.providerId,feeMinor:body.feeMinor,active:body.active});return respond({ok:true});
      }
      case "assign":{
        if(!uuid(body.orderId)||!uuid(body.providerId)||typeof body.reference!=="string"||!TRACKING_REFERENCE.test(body.reference))return invalid();
        await assignShipment(session.userId,{orderId:body.orderId,providerId:body.providerId,reference:body.reference});return respond({ok:true});
      }
      case "event":{
        if(!uuid(body.orderId)||typeof body.status!=="string"||!(SHIPMENT_STATUSES as readonly string[]).includes(body.status))return invalid();
        await addShippingEvent(session.userId,{orderId:body.orderId,status:body.status});return respond({ok:true});
      }
      default:return invalid();
    }
  }catch(error){const code=(error as {code?:string})?.code;return ["23503","23505","23514","22001"].includes(code??"")?invalid():unavailable();}
}
