import { NextResponse } from "next/server";
import { SHIPPING_UUID } from "@/lib/shipping/contracts";
import { shippingEnabled,shippingCustomer,customerTracking } from "@/lib/shipping/shipping.server";
export const dynamic="force-dynamic";
const respond=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(request:Request){
  if(!shippingEnabled())return respond({error:"Shipping test environment unavailable."},503);
  const subject=await shippingCustomer();
  if(!subject)return respond({error:"Authentication required."},401);
  const order=new URL(request.url).searchParams.get("orderId");
  if(!order||!SHIPPING_UUID.test(order))return respond({error:"Invalid order reference."},400);
  try{
    const tracking=await customerTracking(subject,order);
    return tracking?respond({tracking}):respond({error:"Tracking unavailable."},404);
  }catch{return respond({error:"Tracking unavailable."},503);}
}
