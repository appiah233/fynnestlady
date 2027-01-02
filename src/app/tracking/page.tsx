import Link from "next/link";
import { shippingEnabled,shippingCustomer } from "@/lib/shipping/shipping.server";
import { CustomerTracking } from "@/components/shipping/customer-tracking";
export const dynamic="force-dynamic";
export default async function TrackingPage({searchParams}:{searchParams:Promise<{orderId?:string}>}){
  if(!shippingEnabled())return <section className="container-page py-16"><h1 className="text-2xl font-semibold">Track your order</h1><p className="mt-3">Order tracking is not available yet.</p><Link href="/shop" className="underline">Back to shop</Link></section>;
  if(!await shippingCustomer())return <section className="container-page py-16"><h1 className="text-2xl font-semibold">Track your order</h1><p className="mt-3">Sign in to see updates for your own test orders.</p><Link href="/sign-in" className="underline">Sign in</Link></section>;
  const {orderId}=await searchParams;
  return <CustomerTracking initialOrderId={typeof orderId==="string"?orderId:""}/>;
}
