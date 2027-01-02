// Requires PostgreSQL binaries (inc. pgcrypto), openssl and installed npm dependencies.
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { execFileSync, fork, spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const root = process.cwd();
const require = createRequire(join(root, "package.json"));
const pg = require("pg");
const fixtureIssuer = "https://clerk-catalogue-fixture.invalid";
const fixtureId = "user_fixture_catalogue_admin";
const shopperId = "user_fixture_catalogue_shopper";
const fixtureTokens = new Map([["fixture-admin-token", fixtureId], ["fixture-shopper-token", shopperId]]);
const fixtureKey = "sb_publishable_fixture_only";

async function worker() {
  const ts = require("typescript");
  const { NextResponse } = require("next/server");
  const user = new AsyncLocalStorage();
  const gateway = new pg.Pool({
    host: "localhost", port: Number(process.env.FIXTURE_PG_PORT),
    user: "fixture_storage_gateway", password: "storage-fixture-only", database: "postgres",
    ssl: { rejectUnauthorized: true },
  });
  const provider = {
    auth: async () => ({
      userId: user.getStore() === "admin" ? fixtureId : user.getStore() === "shopper" ? shopperId : null,
      getToken: async () => user.getStore() === "admin" ? "fixture-admin-token"
        : user.getStore() === "shopper" ? "fixture-shopper-token" : null,
    }),
    currentUser: async () => ({ emailAddresses: [], publicMetadata: {} }),
  };
  async function simulateStorage(pathname, method, headers, raw) {
    // Real supabase-js HTTP messages, native row policies and disk-backed object bytes;
    // this fixture does not emulate Clerk JWT verification or the hosted Storage service.
    const failure = join(process.env.FIXTURE_OBJECTS_DIR, "simulate-failure");
    if (existsSync(failure)) return Response.json({ message: "fixture storage offline" }, { status: 503 });
    if (headers.apikey !== fixtureKey || headers.authorization === "Bearer " + fixtureKey) {
      return Response.json({ message: "fixture API key transport" }, { status: 401 });
    }
    const subject = fixtureTokens.get(headers.authorization?.replace(/^Bearer /, ""));
    const key = pathname.match(/^\/storage\/v1\/object\/(?:authenticated\/)?catalogue-images\/(products\/[a-f\d-]{36})$/)?.[1];
    if (!key) return Response.json({ message: "unknown fixture route" }, { status: 404 });
    const id = key.split("/").at(-1);
    const file = join(process.env.FIXTURE_OBJECTS_DIR, id);
    const client = await gateway.connect();
    try {
      await client.query("begin");
      await client.query(subject ? "set local role authenticated" : "set local role anon");
      await client.query(`select set_config('test.storage.operation',$1,true),
        set_config('request.jwt.claims',$2,true)`,
        [method === "POST" ? "object.upload" : "object.get_authenticated",
          JSON.stringify(subject ? { sub: subject, iss: fixtureIssuer } : {})]);
      if (method === "POST") {
        if (headers["x-upsert"] !== "false") throw new Error("upsert not disabled");
        const metadata = { size: raw.length, mimetype: headers["content-type"] };
        await client.query(`insert into storage.objects(bucket_id,name,owner_id,metadata)
          values ('catalogue-images',$1,$2,$3)`, [key, subject, JSON.stringify(metadata)]);
        writeFileSync(file, raw, { flag: "wx", mode: 0o600 });
        await client.query("commit");
        return Response.json({ Key: "catalogue-images/" + key, Id: id });
      }
      const { rows } = await client.query("select metadata from storage.objects where bucket_id='catalogue-images' and name=$1", [key]);
      await client.query("commit");
      if (!rows.length || !existsSync(file)) return Response.json({ message: "not found" }, { status: 404 });
      return new Response(readFileSync(file), { headers: { "Content-Type": rows[0].metadata.mimetype } });
    } catch (error) {
      await client.query("rollback");
      if (error?.code === "42501") return Response.json({ message: "storage policy refused" }, { status: 403 });
      throw error;
    } finally {
      client.release();
    }
  }
  const bindings = {
    "server-only": {}, "@clerk/nextjs/server": provider,
    "next/server": { NextResponse }, "next/cache": { revalidatePath() {} },
  };
  const modules = new Map();
  function load(file) {
    file = resolve(file);
    if (modules.has(file)) return modules.get(file);
    const code = ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    const mod = { exports: {} };
    modules.set(file, mod.exports);
    runInNewContext(code, {
      exports: mod.exports, module: mod, process, Request, Response, Headers, FormData, Buffer,
      URL, URLSearchParams, AbortSignal, fetch, Uint8Array, structuredClone, console,
      require: (id) => {
        if (id in bindings) return bindings[id];
        if (id.startsWith("@/")) return load(join(root, "src", id.slice(2) + ".ts"));
        if (id.startsWith(".")) return load(resolve(dirname(file), id + ".ts"));
        return require(id);
      },
    }, { filename: file });
    return mod.exports;
  }
  const products = load("src/app/api/admin/products/route.ts");
  const item = load("src/app/api/admin/products/[id]/route.ts");
  const upload = load("src/app/api/admin/upload/route.ts");
  const image = load("src/app/media/catalogue/[id]/route.ts");
  const publicCatalogue = load("src/lib/data/products.server.ts");
  const { addCartLine } = load("src/lib/data/cart-lines.ts");
  const { VERIFIED_PRODUCTS } = load("src/lib/data/products.ts");
  const server = createServer(async (incoming, outgoing) => {
    try {
      const url = new URL(incoming.url, process.env.NEXT_PUBLIC_SUPABASE_URL);
      const chunks = [];
      for await (const chunk of incoming) chunks.push(chunk);
      const request = new Request(url, {
        method: incoming.method, headers: incoming.headers,
        ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
      });
      const pathname = url.pathname;
      const response = await user.run(incoming.headers["x-test-session"], async () => {
        const context = { params: Promise.resolve({ id: pathname.split("/").at(-1) }) };
        if (pathname.startsWith("/storage/v1/object/")) {
          return simulateStorage(pathname, incoming.method, incoming.headers, Buffer.concat(chunks));
        }
        if (pathname === "/fixture-cart-check") {
          const prior = VERIFIED_PRODUCTS[0];
          const current = (await publicCatalogue.fetchAllProducts()).find((p) => p.id === prior.id);
          const existing = addCartLine([], prior, prior.variants[0].id, 2);
          if (!current) throw new Error("Owner-approved cart alias missing");
          return Response.json(addCartLine(existing, current, current.variants[0].id, 1));
        }
        if (pathname === "/fixture-read-storefront") {
          return Response.json(await publicCatalogue.fetchAllProducts());
        }
        if (pathname === "/api/admin/products") return products[incoming.method](request);
        if (pathname.startsWith("/api/admin/products/")) return item[incoming.method](request, context);
        if (pathname === "/api/admin/upload") return upload.POST(request);
        if (pathname.startsWith("/media/catalogue/")) return image.GET(request, context);
        return new Response(null, { status: 404 });
      });
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error(error);
      outgoing.writeHead(500).end();
    }
  });
  server.listen(Number(process.env.FIXTURE_HTTP_PORT), "127.0.0.1", () => process.send("started"));
  return;
}

if (process.argv[2] === "worker") {
  await worker();
} else {
  const pgBin = process.env.PG_BIN;
  if (!pgBin) throw new Error("Set PG_BIN to a local PostgreSQL bin directory.");
  const run = (program, args, options = {}) => execFileSync(program, args, {
    env: { ...process.env, PGCONNECT_TIMEOUT: "5" }, encoding: "utf8", stdio: "pipe", ...options,
  });
  const bin = (program) => join(pgBin, program);
  const fixture = mkdtempSync(join(tmpdir(), "fynnest-catalogue-"));
  const data = join(fixture, "data");
  const crt = join(fixture, "test-cert.pem");
  const key = join(fixture, "test-key.pem");
  const wrongCrt = join(fixture, "wrong-cert.pem");
  const wrongKey = join(fixture, "wrong-key.pem");
  const tempPort = async () => {
    const listener = createServer();
    await new Promise((ready) => listener.listen(0, "127.0.0.1", ready));
    const port = listener.address().port;
    await new Promise((ready) => listener.close(ready));
    return port;
  };
  const pgPort = await tempPort();
  const httpPort = await tempPort();
  const base = `http://localhost:${httpPort}`;
  const objects = join(fixture, "storage-objects");
  mkdirSync(objects, { mode: 0o700 });
  let app;
  let database;
  async function ownerQuery(sql, params) {
    const client = new pg.Client({
      host: "localhost", port: pgPort, user: "fixture_owner", password: "owner-fixture-only",
      database: "postgres", ssl: { rejectUnauthorized: true, ca: readFileSync(crt) },
      connectionTimeoutMillis: 5000,
    });
    await client.connect();
    try { return await client.query(sql, params); } finally { await client.end(); }
  }
  const startDb = async () => {
    const log = openSync(join(fixture, "postgres.log"), "a");
    database = spawn(bin("postgres"), ["-D", data], { stdio: ["ignore", log, log] });
    closeSync(log);
    for (let i = 0; i < 20 && database.exitCode === null; i += 1) {
      try { await ownerQuery("select 1"); return; } catch {}
      await new Promise((ready) => setTimeout(ready, 250));
    }
    throw new Error("Local PostgreSQL did not start.");
  };
  const stopDb = () => new Promise((ready) => {
    if (!database || database.exitCode !== null || database.signalCode !== null) return ready();
    database.once("exit", ready);
    database.kill("SIGINT");
  });
  const startApp = (extra = {}) => new Promise((ready, reject) => {
    app = fork(fileURLToPath(import.meta.url), ["worker"], {
      env: {
        ...process.env, NODE_ENV: "production", NODE_EXTRA_CA_CERTS: crt, FIXTURE_HTTP_PORT: String(httpPort),
        FIXTURE_PG_PORT: String(pgPort), NEXT_PUBLIC_SUPABASE_URL: base, FIXTURE_OBJECTS_DIR: objects,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: fixtureKey,
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_fixture_only", CLERK_SECRET_KEY: "local-fixture-only",
        ADMIN_USER_IDS: "user_fixture_catalogue_admin", ADMIN_EMAILS: "",
        FYNNEST_DURABLE_CATALOGUE: "true",
        CATALOGUE_DATABASE_URL: `postgres://fixture_catalogue_writer:writer-fixture-only@localhost:${pgPort}/postgres`,
        CATALOGUE_DATABASE_CA_PEM: readFileSync(crt, "utf8"),
        FYNNESTLADY_STORE_PATH: join(fixture, "fixture-store.json"),
        ...extra,
      },
    });
    app.once("message", (message) => message === "started" ? ready() : reject(new Error(String(message))));
    app.once("error", reject);
    app.once("exit", (code) => reject(new Error(`Fixture app exited: ${code}`)));
  });
  const stopApp = () => new Promise((ready) => {
    if (!app || app.exitCode !== null || app.signalCode !== null) return ready();
    app.once("exit", ready);
    app.kill();
    app = undefined;
  });
  async function http(path, { method = "GET", role, json, form, origin = base } = {}) {
    return fetch(base + path, {
      method,
      headers: {
        ...(role ? { "x-test-session": role } : {}),
        ...(json ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" ? { Origin: origin } : {}),
      },
      body: json ? JSON.stringify(json) : form,
      signal: AbortSignal.timeout(8_000),
    });
  }
  const title = "Synthetic catalogue product";
  const slug = "synthetic-catalogue-product";
  const buildProduct = (imagePath) => ({
    name: title, slug, category: "Skincare", price: 975, image: imagePath,
    variants: [
      { id: "client-id", sku: "FT-WEB-1", name: "Trial", price: 975, stock: 2, size: "10 ml" },
      { id: "client-id-2", sku: "FT-WEB-2", name: "Standard", price: 1900, stock: 11, size: "20 ml" },
    ],
  });
  const form = (bytes, type = "image/png") => {
    const value = new FormData();
    value.set("file", new Blob([bytes], { type }), "fixture.png");
    return value;
  };
  try {
    const pwfile = join(fixture, "owner-fixture-password");
    writeFileSync(pwfile, "owner-fixture-only\n", { mode: 0o600 });
    run(bin("initdb"), ["-D", data, "-U", "fixture_owner", "--no-locale", "-E", "UTF8",
      "--pwfile=" + pwfile, "--auth-local=trust", "--auth-host=scram-sha-256"]);
    run("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes",
      "-keyout", key, "-out", crt, "-days", "1", "-subj", "/CN=localhost",
      "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"]);
    run("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes",
      "-keyout", wrongKey, "-out", wrongCrt, "-days", "1", "-subj", "/CN=wrong-fixture-ca"]);
    writeFileSync(join(data, "postgresql.auto.conf"),
      `listen_addresses='localhost'\nport=${pgPort}\nunix_socket_directories=''\nssl=on\nssl_cert_file='${crt}'\nssl_key_file='${key}'\n`);
    await startDb();
    console.log("Local PostgreSQL started.");
    await ownerQuery(readFileSync("supabase/tests/bootstrap_local.sql", "utf8"));
    for (const file of readdirSync("supabase/migrations").filter((name) => /^\d+_.+\.sql$/.test(name)).sort()) {
      await ownerQuery(readFileSync(join("supabase/migrations", file), "utf8"));
    }
    await ownerQuery(readFileSync("supabase/tests/durable_catalogue_assertions.sql", "utf8"));
    await ownerQuery(`create role fixture_catalogue_writer login password 'writer-fixture-only' in role fynnest_catalogue_writer;
      create role fixture_storage_gateway login password 'storage-fixture-only' in role anon, authenticated;`);
    console.log("Migrations and role assertions passed; starting fixture HTTP application.");
    await startApp();
    const api = "/api/admin/products";
    const up = "/api/admin/upload";
    const png = await require("sharp")({
      create: { width: 320, height: 320, channels: 3, background: "#627894" },
    }).png().toBuffer();
    assert.equal((await http(api, { role: "admin" })).status, 503, "no approved activation");
    await ownerQuery("insert into private.catalogue_activation(storage_origin) values ($1)", ["https://wrong-storage.invalid"]);
    assert.equal((await http(api, { role: "admin" })).status, 503, "mismatched Storage origin");
    await ownerQuery("update private.catalogue_activation set storage_origin=$1", [base]);
    await ownerQuery("insert into private.catalogue_media_admins(clerk_issuer,clerk_subject) values ($1,$2)",
      [fixtureIssuer, fixtureId]);
    assert.equal((await http(api)).status, 401);
    assert.equal((await http(api, { role: "shopper" })).status, 403);
    assert.equal((await http(api, { method: "POST", role: "shopper", json: buildProduct("/product.png") })).status, 403);
    assert.equal((await http(up, { method: "POST", role: "shopper", form: form(png) })).status, 403);
    assert.equal((await http(up, { method: "POST", role: "admin", origin: "https://wrong.invalid", form: form(png) })).status, 403);
    assert.equal((await http(up, { method: "POST", role: "admin", form: form(png.subarray(0, 8)) })).status, 400);

    writeFileSync(join(objects, "simulate-failure"), "");
    assert.equal((await http(up, { method: "POST", role: "admin", form: form(png) })).status, 503);
    rmSync(join(objects, "simulate-failure"));
    assert.equal((await ownerQuery("select count(*)::integer as count from private.catalogue_images where state='pending'")).rows[0].count, 1);
    const uploaded = await http(up, { method: "POST", role: "admin", form: form(png) });
    assert.equal(uploaded.status, 201);
    const path = (await uploaded.json()).url;
    assert.match(path, /^\/media\/catalogue\/[a-f\d-]{36}$/);
    assert.equal((await http(path, { role: "shopper" })).status, 404);
    const objectPath = "/storage/v1/object/catalogue-images/products/" + path.split("/").at(-1);
    const direct = (token) => fetch(base + objectPath, {
      headers: { apikey: fixtureKey, ...(token === fixtureKey ? {} : { Authorization: "Bearer " + token }) },
    });
    assert.equal((await direct("fixture-shopper-token")).status, 404);
    assert.equal((await direct(fixtureKey)).status, 404);
    const privatePreview = await http(path, { role: "admin" });
    assert.equal(privatePreview.status, 200);
    assert.equal(privatePreview.headers.get("cache-control"), "private, no-store");
    const imageBytes = Buffer.from(await privatePreview.arrayBuffer());
    assert.notDeepEqual(await require("sharp")(imageBytes).removeAlpha().raw().toBuffer(), await require("sharp")(png).removeAlpha().raw().toBuffer(), "watermark must change the stored pixels");
    const invalid = await http(api, { method: "POST", role: "admin", json: buildProduct(path.slice(0, -1) + "z") });
    assert.equal(invalid.status, 400);
    const create = await http(api, { method: "POST", role: "admin", json: buildProduct(path) });
    assert.equal(create.status, 201);
    const product = (await create.json()).product;
    assert.equal(product.image, path);
    assert.equal(product.price, 975);
    assert.equal(product.variants.length, 2);
    const update = await http(`${api}/${product.id}`, {
      method: "PATCH", role: "admin",
      json: { name: title + " edited", price: 875, variants: [{ ...product.variants[0], price: 875 }] },
    });
    assert.equal(update.status, 200);
    const updated = (await update.json()).product;
    assert.equal(updated.variants[0].id, product.variants[0].id);
    assert.equal(updated.variants.length, 1);
    assert.equal((await http(product.image)).status, 200);
    assert.equal((await direct(fixtureKey)).status, 200);
    // Fixture owner simulates an approved initial alias import for an existing cart.
    await ownerQuery("update public.products set legacy_cart_id='prod-eden-bliss-deluxe-soap' where id=$1", [product.id]);
    await ownerQuery("update public.product_variants set legacy_cart_id='var-eden-bliss-500ml' where id=$1", [product.variants[0].id]);
    assert.equal((await http(`${api}/${product.id}`, { method: "DELETE", role: "shopper" })).status, 403);

    console.log("Admin HTTP checks passed; restarting application and database.");
    await stopApp();
    await stopDb();
    await startDb();
    await startApp();

    const saved = (await (await http(api, { role: "admin" })).json()).products;
    assert.equal(saved[0].id, product.id);
    assert.equal(saved[0].name, title + " edited");
    assert.equal(saved[0].price, 875);
    const publicData = await http("/fixture-read-storefront");
    assert.equal(publicData.status, 200);
    const visible = (await publicData.json())[0];
    assert.equal(visible.slug, slug);
    assert.equal(visible.price, 875);
    assert.equal(visible.id, "prod-eden-bliss-deluxe-soap");
    assert.deepEqual(visible.variants.map((v) => v.id), ["var-eden-bliss-500ml"]);
    const cart = await (await http("/fixture-cart-check")).json();
    assert.equal(cart.length, 1);
    assert.equal(cart[0].quantity, 3);
    const publicImage = await http(visible.image);
    assert.equal(publicImage.headers.get("content-type"), "image/png");
    assert.equal(publicImage.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(Buffer.from(await publicImage.arrayBuffer()), imageBytes);
    assert.equal((await http(`${api}/${product.id}`, { method: "DELETE", role: "admin" })).status, 200);
    assert.deepEqual(await (await http("/fixture-read-storefront")).json(), [], "no fixture resurrection");
    assert.equal((await http(path)).status, 404);
    assert.equal((await direct(fixtureKey)).status, 404);
    assert.equal((await ownerQuery(`select status from public.products where slug='${slug}'`)).rows[0].status, "archived");

    await stopApp();
    await startApp({ CATALOGUE_DATABASE_CA_PEM: readFileSync(wrongCrt, "utf8") });
    assert.equal((await http(api, { role: "admin" })).status, 503, "incorrect explicit CA must fail closed even with global fixture CA");
    await stopApp();
    await startApp({ CATALOGUE_DATABASE_CA_PEM: "invalid certificate" });
    assert.equal((await http(api, { role: "admin" })).status, 503, "malformed CA must fail closed");
    await stopApp();
    await startApp({ CATALOGUE_DATABASE_URL: "" });
    assert.equal((await http(api, { role: "admin" })).status, 503, "no fixture writes during durable outage");
    console.log("PASS: native PostgreSQL TLS + scoped roles/RLS, real Supabase SDK to local disk-backed Storage protocol fixture, simulated Clerk, HTTP create/edit/archive, legacy cart continuity, cross-origin denial, Storage outage and unpublished/published/archive visibility across independent app/database restarts.");
  } catch (error) {
    console.error(error.stderr || error);
    if (process.env.CATALOGUE_REHEARSAL_DEBUG === "1") {
      try { console.error(readFileSync(join(fixture, "postgres.log"), "utf8")); } catch {}
    }
    throw error;
  } finally {
    await stopApp();
    await stopDb();
    rmSync(fixture, { recursive: true, force: true });
  }
}
