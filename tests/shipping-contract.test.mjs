import test from "node:test";
import assert from "node:assert/strict";
import {GHANA_REGIONS,normalizeDestination,shippingTestEnabled,validFeeMinor,trackingLink,sameShippingOrigin,SHIPMENT_STATUSES} from "../src/lib/shipping/contracts.ts";
test("all sixteen Ghana regions canonicalize, unknown destinations fail closed",()=>{
  assert.equal(GHANA_REGIONS.length,16);
  for(const region of GHANA_REGIONS)assert.deepEqual(normalizeDestination("gh",region.toLowerCase()),{country:"GH",region});
  assert.equal(normalizeDestination("GH","unknown"),null);
  assert.equal(normalizeDestination("ZZ","anything"),null);
  assert.equal(normalizeDestination("EU","Europe"),null);
  assert.equal(normalizeDestination("GB","London\n<script>"),null);
  assert.deepEqual(normalizeDestination("GB","Greater London"),{country:"GB",region:"Greater London"});
});
test("shipping test activation is explicit and never permits production or live Clerk",()=>{
  assert.equal(shippingTestEnabled({NODE_ENV:"development",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_test_fixture"}),false);
  assert.equal(shippingTestEnabled({NODE_ENV:"production",VERCEL_ENV:"production",SHIPPING_TEST_ENABLED:"1",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_test_fixture"}),false);
  assert.equal(shippingTestEnabled({NODE_ENV:"production",VERCEL_ENV:"preview",SHIPPING_TEST_ENABLED:"1",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_live_fixture"}),false);
  assert.equal(shippingTestEnabled({NODE_ENV:"production",VERCEL_ENV:"preview",SHIPPING_TEST_ENABLED:"1",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_test_fixture"}),true);
  assert.equal(shippingTestEnabled({NODE_ENV:"production",SHIPPING_TEST_ENABLED:"1",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"pk_test_fixture"}),false);
});
test("fees are bounded integer minor units; tracking links use hardcoded official HTTPS hosts",()=>{
  for(const invalid of [-1,1.5,NaN,Infinity,"100",100000001])assert.equal(validFeeMinor(invalid),false);
  assert.equal(validFeeMinor(0),true);assert.equal(validFeeMinor(2500),true);
  assert.equal(new URL(trackingLink("dhl","TEST-1")).hostname,"www.dhl.com");
  assert.equal(new URL(trackingLink("fedex","TEST-2")).hostname,"www.fedex.com");
  assert.equal(trackingLink("custom","TEST"),null);
  assert.equal(trackingLink("dhl","https://evil.example?x="),null);
  assert.equal(trackingLink("fedex","abc&next=evil"),null);
  assert.ok(SHIPMENT_STATUSES.includes("arrived_destination"));
});
test("mutating shipping requests require exact origin including scheme and port",()=>{
  const local="https://test.example/api/admin/shipping";
  assert.equal(sameShippingOrigin(new Request(local,{method:"POST",headers:{origin:"https://test.example"}})),true);
  for(const origin of ["https://evil.example","http://test.example","https://test.example:444","null"])assert.equal(sameShippingOrigin(new Request(local,{method:"POST",headers:{origin}})),false);
  assert.equal(sameShippingOrigin(new Request(local,{method:"POST"})),false);
});
