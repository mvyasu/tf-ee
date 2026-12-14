import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { resolveRelative } from "../util/path"
import { cluesOf, imageUrl, isArtwork, statusLabel } from "./clues"
import style from "./styles/clues.scss"

const ClueGrid: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  if (!isArtwork(fileData)) return null
  const clues = cluesOf(fileData, allFiles)
  if (clues.length === 0) return null
  return (
    <div class="clue-grid">
      {clues.map((c) => {
        const fm = c.frontmatter!
        const img = imageUrl(fileData.slug!, fm.image)
        const status = String(fm.status ?? "unknown")
        return (
          <a class="clue-tile internal" href={resolveRelative(fileData.slug!, c.slug!)}>
            <div class="clue-thumb">
              {img ? <img src={img} alt="" loading="lazy" /> : <span>No image yet</span>}
            </div>
            <div class="clue-label">
              <span class={`clue-num status-${status}`}>{String(fm.number)}</span>
              <span class="clue-title">{fm.title}</span>
            </div>
            <span class={`clue-status status-${status}`}>{statusLabel[status] ?? status}</span>
          </a>
        )
      })}
    </div>
  )
}

ClueGrid.css = style
export default (() => ClueGrid) satisfies QuartzComponentConstructor
