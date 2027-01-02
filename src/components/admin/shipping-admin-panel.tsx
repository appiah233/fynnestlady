"use client";
import {useCallback,useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {GHANA_REGIONS,SHIPMENT_STATUSES,trackingLink,type ShippingAdminData,type Tracking,type Provider,type Rate} from "@/lib/shipping/contracts";
const input="w-full min-h-11 rounded-lg border border-[#b8adb4] bg-white px-3 text-sm focus:outline-[#7c184a]";
const button="min-h-11 rounded-full bg-[#7c184a] px-5 py-2 text-white font-semibold disabled:opacity-50";
const card="min-w-0 rounded-2xl border border-[#e8e1e5] bg-white p-5 shadow-sm";
function label(status:string){return status.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());}
export function ShippingAdminPanel(){
  const[data,setData]=useState<ShippingAdminData|null>(null);
  const[message,setMessage]=useState("");
  const[busy,setBusy]=useState(false);
  const[editing,setEditing]=useState<Provider|null>(null);
  const[rate,setRate]=useState<Rate|null>(null);
  const[tracking,setTracking]=useState<Tracking|null>(null);
  const[orderId,setOrderId]=useState("");
  const refresh=useCallback(async()=>{
    const response=await fetch("/api/admin/shipping",{cache:"no-store"});
    if(!response.ok)throw new Error("Shipping test data unavailable.");
    setData(await response.json());
  },[]);
  useEffect(()=>{refresh().catch(()=>setMessage("Shipping test data unavailable. Check the test environment configuration."));},[refresh]);
  async function submit(event:FormEvent<HTMLFormElement>,action:string){
    event.preventDefault();setBusy(true);setMessage("");
    const form=new FormData(event.currentTarget),v=(k:string)=>String(form.get(k)??"");
    const body=action==="provider"?{action,id:editing?.id??null,name:v("name"),scope:v("scope"),carrier:v("carrier"),capability:v("capability"),active:form.has("active")}
      :action==="rate"?{action,providerId:v("provider"),country:v("country"),region:v("region"),feeMinor:Number(v("fee")),active:form.has("active")}
      :action==="assign"?{action,orderId:v("order"),providerId:v("provider"),reference:v("reference")}
      :{action,orderId,status:v("status")};
    try{
      const r=await fetch("/api/admin/shipping",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if(!r.ok)throw new Error("Unable to save. Check the details and test environment.");
      await refresh();if(action==="provider")setEditing(null);if(action==="rate")setRate(null);
      if(action==="event")await loadTracking(orderId);
      setMessage("Saved in the isolated test environment.");
    }catch(error){setMessage(error instanceof Error?error.message:"Unable to save shipping details.");}
    finally{setBusy(false);}
  }
  async function loadTracking(id:string){
    setOrderId(id);setTracking(null);if(!id)return;
    try{const r=await fetch("/api/admin/shipping?orderId="+encodeURIComponent(id),{cache:"no-store"});if(r.status===404)return;if(!r.ok)throw new Error();const json=await r.json();setTracking(json.tracking);}
    catch{setMessage("Tracking could not be loaded.");}
  }
  const trackingUrl=tracking?trackingLink(tracking.carrier,tracking.trackingReference):null;
  return <section className="container-page py-8 sm:py-12">
    <Link href="/admin" className="inline-flex min-h-11 items-center underline">Back to Control House</Link>
    <div className="my-5"><p className="text-sm font-semibold uppercase tracking-wide text-[#7c184a]">Fulfilment · test only</p><h1 className="text-3xl font-semibold">Delivery and tracking</h1><p className="mt-2 max-w-3xl text-[#666]">Manage your delivery companies, country and regional rates, and shipment updates. Carrier integrations are not connected. Manual updates and notification rehearsals are explicitly test-only.</p></div>
    <p role="status" aria-live="polite" className="min-h-10 text-sm text-[#7c184a]">{message}</p>
    {!data?<p>Loading shipping settings or awaiting test configuration…</p>:<div className="grid gap-6 lg:grid-cols-2">
      <section className={card}><h2 className="text-xl font-semibold">Delivery providers</h2><p className="mb-4 text-sm">Add DHL, FedEx or any other local/international provider. Live pending means tracking credentials are not connected.</p>
        <form key={editing?.id??"new"} className="grid gap-3" onSubmit={e=>submit(e,"provider")}>
          <label>Provider name<input className={input} name="name" required maxLength={100} defaultValue={editing?.name}/></label>
          <label>Service area<select className={input} name="scope" defaultValue={editing?.scope??"local"}><option value="local">Ghana local</option><option value="international">International</option><option value="both">Both</option></select></label>
          <label>Carrier<select className={input} name="carrier" defaultValue={editing?.carrier??"custom"}><option value="custom">Other / independent carrier</option><option value="dhl">DHL</option><option value="fedex">FedEx</option></select></label>
          <label>Tracking capability<select className={input} name="capability" defaultValue={editing?.capability??"manual"}><option value="manual">Manual test updates</option><option value="carrier_live_pending">Live integration pending</option></select></label>
          <label className="flex min-h-11 gap-2 items-center"><input type="checkbox" name="active" defaultChecked={editing?.active??false}/>Available to test shoppers</label>
          <div className="flex flex-wrap gap-2"><button className={button} disabled={busy}>{editing?"Update provider":"Add provider"}</button>{editing&&<button type="button" onClick={()=>setEditing(null)} className="min-h-11 underline">Cancel edit</button>}</div>
        </form>
        <ul className="mt-5 divide-y">{data.providers.map(x=><li key={x.id} className="flex flex-wrap gap-3 justify-between py-3"><div><p className="font-semibold">{x.name}</p><p className="text-sm">{label(x.scope)} · {x.active?"Active":"Inactive"} · {label(x.capability)}</p></div><button className="min-h-11 underline" onClick={()=>setEditing(x)}>Edit {x.name}</button></li>)}</ul>
      </section>
      <section className={card}><h2 className="text-xl font-semibold">Regional delivery rates</h2><p className="mb-4 text-sm">Exact rate per country, region and provider; enter Ghana pesewas (e.g. 2500 = GH₵25.00). No fallback price.</p>
        <form key={rate?rate.provider_id+rate.country+rate.region:"new-rate"} className="grid gap-3" onSubmit={e=>submit(e,"rate")}>
          <label>Provider<select className={input} name="provider" required defaultValue={rate?.provider_id??""}><option value="">Select provider</option>{data.providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Country ISO code<input className={input} name="country" required maxLength={2} defaultValue={rate?.country??"GH"} placeholder="GH"/></label>
          <label>Region or state<input className={input} name="region" required maxLength={100} list="ghana-regions" defaultValue={rate?.region}/></label>
          <datalist id="ghana-regions">{GHANA_REGIONS.map(r=><option key={r} value={r}/>)}</datalist>
          <label>Fee in pesewas<input className={input} name="fee" type="number" min={0} max={100000000} step={1} required defaultValue={rate?.fee_minor}/></label>
          <label className="flex min-h-11 gap-2 items-center"><input type="checkbox" name="active" defaultChecked={rate?.active??false}/>Active rate</label>
          <div className="flex flex-wrap gap-2"><button className={button} disabled={busy}>{rate?"Update rate":"Save rate"}</button>{rate&&<button type="button" onClick={()=>setRate(null)} className="min-h-11 underline">Cancel edit</button>}</div>
        </form>
        <ul className="mt-5 divide-y">{data.rates.map(r=><li key={r.provider_id+r.country+r.region} className="flex flex-wrap gap-3 justify-between py-3"><div><p className="font-semibold">{r.country} · {r.region}</p><p className="text-sm">{data.providers.find(p=>p.id===r.provider_id)?.name} · GH₵{(r.fee_minor/100).toFixed(2)} · {r.active?"Active":"Inactive"}</p></div><button className="min-h-11 underline" onClick={()=>setRate(r)}>Edit rate</button></li>)}</ul>
      </section>
      <section className={card+" lg:col-span-2"}><h2 className="text-xl font-semibold">Shipment tracking</h2><p className="mb-4 text-sm">Only paid synthetic orders appear. Never enter a real tracking reference or customer data in this test.</p>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={e=>submit(e,"assign")}>
          <label>Paid test order<select className={input} name="order" required><option value="">Select order</option>{data.orders.filter(o=>!o.shipment).map(o=><option key={o.orderId} value={o.orderId}>{o.orderId} · {o.country}</option>)}</select></label>
          <label>Delivery provider<select className={input} name="provider" required><option value="">Select provider</option>{data.providers.filter(p=>p.active).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Test tracking reference (starts with TEST-)<input className={input} name="reference" required pattern="TEST-[A-Za-z0-9-]{1,95}" placeholder="TEST-1234"/></label>
          <button className={button+" self-end"} disabled={busy}>Assign shipment</button>
        </form>
        <label className="mt-5 block">View test shipment<select className={input} value={orderId} onChange={e=>loadTracking(e.target.value)}><option value="">Select shipment</option>{data.orders.filter(o=>o.shipment).map(o=><option key={o.orderId} value={o.orderId}>{o.orderId}</option>)}</select></label>
        {tracking&&<div className="mt-5 rounded-xl bg-[#faf5f8] p-4"><p className="font-semibold">{tracking.providerName} · {tracking.trackingReference}</p><p className="text-sm">Manual test timeline. Not live carrier data.</p>{trackingUrl&&<a className="underline" href={trackingUrl} target="_blank" rel="noopener noreferrer">Official carrier tracking (external)</a>}
          <ol className="my-4 grid gap-2">{tracking.events.map((ev,index)=><li key={ev.recordedAt+index}>{label(ev.status)} · <time dateTime={ev.recordedAt}>{new Date(ev.recordedAt).toLocaleString()}</time></li>)}</ol>
          <form className="flex flex-wrap items-end gap-3" onSubmit={e=>submit(e,"event")}><label className="flex-1">Record manual test update<select className={input} name="status" required><option value="">Select status</option>{SHIPMENT_STATUSES.filter(s=>s!=="booked"&&(s!=="arrived_destination"||data.orders.find(o=>o.orderId===orderId)?.country!=="GH")).map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label><button className={button} disabled={busy}>Record update</button></form>
        </div>}
      </section>
    </div>}
  </section>;
}
