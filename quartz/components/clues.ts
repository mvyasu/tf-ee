import { QuartzPluginData } from "../plugins/vfile"
import { FullSlug, resolveRelative } from "../util/path"

export type ClueStatus = "solved" | "deciphered" | "unsolved" | "mostly-solved" | "unknown"

export const statusLabel: Record<string, string> = {
  solved: "Solved",
  deciphered: "Deciphered",
  "mostly-solved": "Mostly solved",
  unsolved: "Unsolved",
  unknown: "Not checked",
}

const baseName = (p?: string) => (p ?? "").split(/[\\/]/).pop()!.replace(/\.md$/, "")

// "[[THE_FINALS_ISEUL-T_wallpaper.png]]" -> "THE_FINALS_ISEUL-T_wallpaper.png"
export const linkTarget = (v: unknown) =>
  String(v ?? "")
    .replace(/^\[\[|\]\]$/g, "")
    .split("|")[0]
    .trim()

export const isClue = (f: QuartzPluginData) => f.frontmatter?.type === "clue"
export const isArtwork = (f: QuartzPluginData) => f.frontmatter?.type === "artwork"

export function artworkOf(clue: QuartzPluginData, allFiles: QuartzPluginData[]) {
  const target = linkTarget(clue.frontmatter?.artwork)
  return allFiles.find((f) => baseName(f.filePath) === target)
}

export function cluesOf(artwork: QuartzPluginData, allFiles: QuartzPluginData[]) {
  const name = baseName(artwork.filePath)
  return allFiles
    .filter((f) => isClue(f) && linkTarget(f.frontmatter?.artwork) === name)
    .sort((a, b) => Number(a.frontmatter?.number ?? 0) - Number(b.frontmatter?.number ?? 0))
}

// An image is either a full URL (hosted elsewhere) or a file name in content/media
export function imageUrl(from: FullSlug, image: unknown): string | undefined {
  const v = String(image ?? "").trim()
  if (!v) return undefined
  if (/^https?:\/\//.test(v)) return v
  // "static/og-image.png" is a path from the site root; a bare name lives in content/media
  return resolveRelative(from, (v.includes("/") ? v : "media/" + v) as FullSlug)
}
