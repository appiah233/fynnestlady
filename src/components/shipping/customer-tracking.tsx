"use client";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import {trackingLink,type Tracking} from "@/lib/shipping/contracts";
export function CustomerTracking({initialOrderId}:{initialOrderId:string}){
  const[order,setOrder]=useState(initialOrderId);
  const[tracking,setTracking]=useState<Tracking|null>(null);
  const[message,setMessage]=useState("");
  const[busy,setBusy]=useState(false);
  const load=useCallback(async(id:string)=>{
    if(!id)return;setBusy(true);setTracking(null);setMessage("");
    try{const r=await fetch("/api/shipping/tracking?orderId="+encodeURIComponent(id),{cache:"no-store"});if(!r.ok)throw new Error();const data=await r.json();setTracking(data.tracking);}
    catch{setMessage("Tracking is not available for this order.");}finally{setBusy(false);}
  },[]);
  useEffect(()=>{if(initialOrderId)void load(initialOrderId);},[initialOrderId,load]);
  const onSubmit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();void load(order);};
  const url=tracking?trackingLink(tracking.carrier,tracking.trackingReference):null;
  return <section className="container-page py-12"><div className="mx-auto max-w-xl rounded-2xl border border-[#e8e1e5] p-6 shadow-sm sm:p-8"><p className="text-sm font-semibold text-[#7c184a]">Shipment · test environment</p><h1 className="my-2 text-3xl font-semibold">Track your order</h1><p className="mb-5 text-sm text-[#555]">Check the latest recorded status for your order. Test updates are entered manually, not supplied live by a carrier.</p>
    <form onSubmit={onSubmit} className="grid gap-3"><label>Order reference<input className="block min-h-11 w-full rounded-lg border border-[#b8adb4] px-3" required value={order} onChange={e=>setOrder(e.target.value)} placeholder="Order ID"/></label><button className="min-h-11 rounded-full bg-[#7c184a] px-5 py-2 font-semibold text-white disabled:opacity-50" disabled={busy}>{busy?"Checking…":"Check tracking"}</button></form>
    <p aria-live="polite" role="status" className="mt-3 text-sm">{message}</p>
    {tracking&&<div className="mt-6"><h2 className="text-xl font-semibold">{tracking.providerName}</h2><p className="break-all text-sm">Tracking reference: {tracking.trackingReference}</p>{url&&<a href={url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold underline">Open official carrier tracking</a>}<ol className="mt-4 grid gap-4 border-l-2 border-[#d6b4c5] pl-4">{tracking.events.map((ev,index)=><li key={ev.recordedAt+index}><p className="font-semibold capitalize">{ev.status.replaceAll("_"," ")}</p><time dateTime={ev.recordedAt} className="text-sm text-[#666]">{new Date(ev.recordedAt).toLocaleString()}</time></li>)}</ol></div>}
  </div></section>;
}
