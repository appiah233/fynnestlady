import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import { catalogueSameOrigin, catalogueUnavailable, catalogueWriteMode } from "@/lib/data/catalogue-write-guard.server";
import { saveCatalogueImage } from "@/lib/data/catalogue-durable.server";
import { CATALOGUE_IMAGE_LIMIT } from "@/lib/data/catalogue-images";

const MAX_UPLOAD_BYTES = CATALOGUE_IMAGE_LIMIT;

const ALLOWED_MIME_TYPES = new Map<string, "jpg" | "png" | "webp">([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function detectImageType(buffer: Buffer): "jpg" | "png" | "webp" | null {
  // JPEG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "webp";
  }

  return null;
}

async function parseUpload(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing upload body.");
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_UPLOAD_BYTES + 64 * 1024) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return new Response(Buffer.concat(chunks), {
    headers: { "Content-Type": request.headers.get("content-type") ?? "" },
  }).formData();
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.authorized) {
    const status = session.reason === "unauthenticated" ? 401 : 403;
    return NextResponse.json(
      {
        error:
          status === 401
            ? "Authentication required."
            : "Admin access required.",
      },
      { status }
    );
  }

  const mode = catalogueWriteMode(session);
  if (mode === "disabled") return catalogueUnavailable();
  if (mode === "durable" && !catalogueSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin catalogue write denied." }, { status: 403 });
  }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) {
    return NextResponse.json({ error: "Image must be 4 MB or smaller." }, { status: 413 });
  }

  let formData: FormData;
  try {
    const parsed = await parseUpload(request);
    if (!parsed) return NextResponse.json({ error: "Image must be 4 MB or smaller." }, { status: 413 });
    formData = parsed;
  } catch {
    return NextResponse.json(
      { error: "Request must be multipart/form-data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return NextResponse.json(
      { error: "Please attach an image file under the 'file' field." },
      { status: 400 }
    );
  }

  if (file.size <= 0) {
    return NextResponse.json(
      { error: "Uploaded file is empty." },
      { status: 400 }
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image must be 4 MB or smaller." },
      { status: 400 }
    );
  }

  const expectedExt = ALLOWED_MIME_TYPES.get(file.type.toLowerCase());
  if (!expectedExt) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, and WebP images are supported." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image must be between 1 byte and 4 MB." },
      { status: 400 }
    );
  }

  const detectedExt = detectImageType(buffer);
  if (!detectedExt || detectedExt !== expectedExt) {
    return NextResponse.json(
      {
        error:
          "File content does not match a valid JPEG, PNG, or WebP image.",
      },
      { status: 400 }
    );
  }

  if (mode === "durable") {
    let sanitized: Buffer;
    try {
      sanitized = await sharp(buffer, { limitInputPixels: 16_000_000, failOn: "warning" })
        .rotate().resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
        .toFormat(detectedExt === "jpg" ? "jpeg" : detectedExt)
        .toBuffer();
    } catch {
      return NextResponse.json({ error: "The image cannot be decoded or is too large." }, { status: 400 });
    }
    if (sanitized.length > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "The processed image exceeds 4 MB." }, { status: 413 });
    }
    try {
      const url = await saveCatalogueImage(session, file.type.toLowerCase(), sanitized);
      return NextResponse.json({ url, filename: url.split("/").at(-1) }, {
        status: 201, headers: { "Cache-Control": "private, no-store" },
      });
    } catch {
      return catalogueUnavailable();
    }
  }

  const safeName = `product-${Date.now()}-${randomBytes(6).toString("hex")}.${detectedExt}`;
  const uploadsDir = path.join(
    process.cwd(),
    "public",
    "images",
    "products",
    "uploads"
  );
  const destination = path.join(uploadsDir, safeName);

  try {
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(destination, buffer);
  } catch {
    return NextResponse.json(
      { error: "Unable to save uploaded image on this filesystem." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      url: `/images/products/uploads/${safeName}`,
      filename: safeName,
    },
    { status: 201 }
  );
}
