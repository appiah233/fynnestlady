import Link from "next/link";
import { shippingEnabled, shippingAdmin } from "@/lib/shipping/shipping.server";
import { ShippingAdminPanel } from "@/components/admin/shipping-admin-panel";
export const dynamic="force-dynamic";
export default async function ShippingAdminPage(){
  if(!shippingEnabled())return <section className="container-page py-16"><h1 className="text-2xl font-semibold">Delivery management</h1><p className="mt-3">Shipping management is reserved for an isolated test environment.</p><Link className="underline" href="/admin">Back to dashboard</Link></section>;
  const session=await shippingAdmin();
  if(!session)return <section className="container-page py-16"><h1 className="text-2xl font-semibold">Admin access required</h1><Link className="underline" href="/admin">Return to admin sign-in</Link></section>;
  return <ShippingAdminPanel/>;
}
