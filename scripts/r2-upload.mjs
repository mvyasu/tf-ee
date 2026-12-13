#!/usr/bin/env node
// Upload images to the Cloudflare R2 bucket and print their public URLs.
//
//   node scripts/r2-upload.mjs <prefix> <file> [file...]
//   node scripts/r2-upload.mjs level-3/poweris annotated.jpg Steps_Face.png
//
// Reads R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET and
// R2_PUBLIC_URL from the environment. No dependencies: signs requests with
// AWS Signature V4 using node:crypto.
import { createHash, createHmac } from "node:crypto"
import { readFile } from "node:fs/promises"
import { basename, extname } from "node:path"

const env = (k) => {
  const v = process.env[k]
  if (!v) {
    console.error(`Missing environment variable ${k}`)
    process.exit(1)
  }
  return v
}

const [prefix, ...files] = process.argv.slice(2)
if (!prefix || files.length === 0) {
  console.error("Usage: node scripts/r2-upload.mjs <prefix> <file> [file...]")
  process.exit(1)
}

const account = env("R2_ACCOUNT_ID")
const accessKey = env("R2_ACCESS_KEY_ID")
const secretKey = env("R2_SECRET_ACCESS_KEY")
const bucket = env("R2_BUCKET")
const publicUrl = env("R2_PUBLIC_URL").replace(/\/$/, "")
const host = `${account}.r2.cloudflarestorage.com`

const types = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
}

const sha256 = (data) => createHash("sha256").update(data).digest("hex")
const hmac = (key, data) => createHmac("sha256", key).update(data).digest()
// encode each path segment the way S3 expects
const encodeKey = (key) =>
  key
    .split("/")
    .map((s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()))
    .join("/")

async function put(key, body, contentType) {
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "")
  const day = amzDate.slice(0, 8)
  const path = `/${bucket}/${encodeKey(key)}`
  const payloadHash = sha256(body)
  const headers = {
    "content-type": contentType,
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  }
  const signedHeaders = Object.keys(headers).sort().join(";")
  const canonical = [
    "PUT",
    path,
    "",
    ...Object.keys(headers)
      .sort()
      .map((h) => `${h}:${headers[h]}`),
    "",
    signedHeaders,
    payloadHash,
  ].join("\n")
  const scope = `${day}/auto/s3/aws4_request`
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n")
  const kSigning = hmac(hmac(hmac(hmac("AWS4" + secretKey, day), "auto"), "s3"), "aws4_request")
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex")
  const res = await fetch(`https://${host}${path}`, {
    method: "PUT",
    headers: {
      ...headers,
      authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
    body,
  })
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`)
}

for (const file of files) {
  const name = basename(file)
  const type = types[extname(name).toLowerCase()]
  if (!type) {
    console.error(`Skipping ${file}: not an image`)
    continue
  }
  const key = `${prefix.replace(/^\/|\/$/g, "")}/${name}`
  await put(key, await readFile(file), type)
  console.log(`${name}\t${publicUrl}/${encodeKey(key)}`)
}
