import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative } from "../util/path"
import { artworkOf, cluesOf, isClue, statusLabel } from "./clues"
import style from "./styles/clues.scss"

// Title block for a clue page: breadcrumbs through its artwork, number, position, status
const ClueHeader: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  if (!isClue(fileData)) return null
  const fm = fileData.frontmatter!
  const art = artworkOf(fileData, allFiles)
  const siblings = art ? cluesOf(art, allFiles) : []
  const status = String(fm.status ?? "unknown")
  const here = fileData.slug!

  // folder pages above the artwork, e.g. The Big Whoop, Level 3 - The Hunt
  const crumbs: { title: string; slug: FullSlug }[] = [{ title: "Home", slug: "index" as FullSlug }]
  if (art) {
    const parts = art.slug!.split("/").slice(0, -1)
    for (let i = 1; i <= parts.length; i++) {
      const folder = (parts.slice(0, i).join("/") + "/index") as FullSlug
      const page = allFiles.find((f) => f.slug === folder)
      if (page)
        crumbs.push({ title: String(page.frontmatter?.title ?? parts[i - 1]), slug: folder })
    }
    crumbs.push({ title: String(art.frontmatter?.title), slug: art.slug! })
  }

  return (
    <div class="clue-header">
      <nav class="breadcrumb-container" aria-label="breadcrumbs">
        {crumbs.map((c) => (
          <div class="breadcrumb-element">
            <a href={resolveRelative(here, c.slug)}>{c.title}</a>
            <p>{" ❯ "}</p>
          </div>
        ))}
        <div class="breadcrumb-element">
          <a href="">{fm.title}</a>
        </div>
      </nav>
      <h1 class="article-title clue-h1">
        <span class={`clue-num big status-${status}`}>{String(fm.number)}</span>
        {fm.title}
      </h1>
      <p class="clue-sub">
        {art ? (
          <>
            Clue {String(fm.number)} of {siblings.length} in{" "}
            <a class="internal" href={resolveRelative(here, art.slug!)}>
              {art.frontmatter?.title}
            </a>
          </>
        ) : (
          "Clue"
        )}
        <span class={`clue-status status-${status}`}>{statusLabel[status] ?? status}</span>
      </p>
    </div>
  )
}

ClueHeader.css = style
export default (() => ClueHeader) satisfies QuartzComponentConstructor
