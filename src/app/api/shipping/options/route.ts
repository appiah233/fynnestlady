import { NextResponse } from "next/server";
import { normalizeDestination } from "@/lib/shipping/contracts";
import { shippingEnabled,shippingCustomer,shippingOptions } from "@/lib/shipping/shipping.server";
export const dynamic="force-dynamic";
const respond=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
  if(!shippingEnabled())return respond({error:"Shipping test environment unavailable."},503);
  if(!await shippingCustomer())return respond({error:"Authentication required."},401);
  const query=new URL(request.url).searchParams;
  const dest=normalizeDestination(query.get("country"),query.get("region"));
  if(!dest)return respond({error:"Select a valid country and region."},400);
  try{return respond({options:await shippingOptions(dest.country,dest.region)});}
  catch{return respond({error:"Delivery options unavailable."},503);}
}
