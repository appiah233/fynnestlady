export const GHANA_REGIONS = ["Ahafo","Ashanti","Bono","Bono East","Central","Eastern","Greater Accra","North East","Northern","Oti","Savannah","Upper East","Upper West","Volta","Western","Western North"] as const;
export const SHIPMENT_STATUSES = ["booked","collected","in_transit","arrived_destination","out_for_delivery","delivered","exception"] as const;
export const SHIPPING_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const TRACKING_REFERENCE = /^TEST-[A-Za-z0-9-]{1,95}$/;
export type ShippingOption = {providerId:string;providerName:string;country:string;region:string;feeMinor:number;currency:"GHS"};
export type Tracking = {orderId:string;providerName:string;carrier:"dhl"|"fedex"|"custom";trackingReference:string;source:"manual_test";events:{status:typeof SHIPMENT_STATUSES[number];recordedAt:string}[]};
export type Provider = {id:string;name:string;scope:"local"|"international"|"both";capability:"manual"|"carrier_live_pending";carrier:"dhl"|"fedex"|"custom";active:boolean};
export type Rate = {provider_id:string;country:string;region:string;fee_minor:number;active:boolean};
export type ShippingAdminData = {providers:Provider[];rates:Rate[];orders:{orderId:string;country:string;shipment:null|{order_id:string;provider_name:string;tracking_reference:string}}[]};
export function shippingTestEnabled(env:{NODE_ENV?:string;VERCEL_ENV?:string;SHIPPING_TEST_ENABLED?:string;NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?:string}) {
  return env.SHIPPING_TEST_ENABLED==="1" && env.VERCEL_ENV!=="production"
    && (env.NODE_ENV!=="production" || env.VERCEL_ENV==="preview")
    && Boolean(env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_"));
}
export function normalizeDestination(country:unknown,region:unknown):{country:string;region:string}|null {
  if(typeof country!=="string"||typeof region!=="string") return null;
  const c=country.trim().toUpperCase(), r=region.trim();
  if(!/^[A-Z]{2}$/.test(c)||r.length<1||r.length>100||/[\p{Cc}\p{Cf}]/u.test(r))return null;
  if(!new Set("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ")).has(c)) return null;
  if(c==="GH") {
    const canonical=GHANA_REGIONS.find(x=>x.toLowerCase()===r.toLowerCase());
    return canonical?{country:c,region:canonical}:null;
  }
  return {country:c,region:r};
}
export function trackingLink(carrier:Tracking["carrier"],reference:string):string|null {
  if(!TRACKING_REFERENCE.test(reference))return null;
  if(carrier==="dhl") return "https://www.dhl.com/global-en/home/tracking.html?tracking-id="+encodeURIComponent(reference);
  if(carrier==="fedex") return "https://www.fedex.com/fedextrack/?trknbr="+encodeURIComponent(reference);
  return null;
}
export function validFeeMinor(value:unknown):value is number {
  return typeof value==="number"&&Number.isSafeInteger(value)&&value>=0&&value<=100000000;
}
export function sameShippingOrigin(request:Request) {
  return request.headers.get("origin")===new URL(request.url).origin;
}
