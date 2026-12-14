#!/usr/bin/env node
// Upload FINALIZED clue images (annotated images, steps images) to imgbb and print their URLs.
// Only run this after the images have been reviewed and approved. The imgbb API
// cannot put images in an album, so add them to the artwork's album on imgbb.com
// afterwards. The API cannot delete either: each upload's delete link is saved
// in annotations/uploads.json in case one has to be removed.
//
//   IMGBB_API_KEY=... node scripts/imgbb-upload.mjs <files...>
//
// Official artwork is not uploaded: link the copy on THE FINALS Wiki instead.
// Every upload is recorded in annotations/uploads.json by content hash, so
// running it again only uploads new or changed files and never floods the account.
// Keep the key out of the repository: pass it in the environment.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { basename, extname } from "node:path"

const key = process.env.IMGBB_API_KEY
const files = process.argv.slice(2)
if (!key || files.length === 0) {
  console.error("usage: IMGBB_API_KEY=... node scripts/imgbb-upload.mjs <files...>")
  process.exit(1)
}

const manifestPath = new URL("../annotations/uploads.json", import.meta.url)
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {}

for (const file of files) {
  const bytes = readFileSync(file)
  const hash = createHash("sha256").update(bytes).digest("hex")
  const name = basename(file, extname(file))
  if (manifest[hash]) {
    console.log(`${basename(file)}\t${manifest[hash].url}\t(already uploaded)`)
    continue
  }
  const form = new FormData()
  form.append("image", bytes.toString("base64"))
  form.append("name", name)
  const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(key)}`, { method: "POST", body: form })
  const body = await res.json().catch(() => ({}))
  if (!res.ok || !body.success) {
    console.error(`${basename(file)}: upload failed (${res.status}) ${body?.error?.message ?? ""}`)
    process.exitCode = 1
    continue
  }
  manifest[hash] = { file: basename(file), url: body.data.url, delete_url: body.data.delete_url, uploaded: new Date().toISOString().slice(0, 10) }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n")
  console.log(`${basename(file)}\t${body.data.url}`)
}
