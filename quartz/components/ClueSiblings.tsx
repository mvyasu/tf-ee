import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { resolveRelative } from "../util/path"
import { artworkOf, cluesOf, isArtwork, isClue } from "./clues"
import style from "./styles/clues.scss"

// Right sidebar list of every clue on the same artwork (or on this artwork)
const ClueSiblings: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  const art = isClue(fileData)
    ? artworkOf(fileData, allFiles)
    : isArtwork(fileData)
      ? fileData
      : undefined
  if (!art) return null
  const clues = cluesOf(art, allFiles)
  if (clues.length === 0) return null
  return (
    <div class="clue-siblings">
      <h3>{isClue(fileData) ? "Other clues on this artwork" : "Clues"}</h3>
      <ul>
        {clues.map((c) => {
          const status = String(c.frontmatter?.status ?? "unknown")
          return (
            <li>
              <a
                class={c.slug === fileData.slug ? "internal current" : "internal"}
                href={resolveRelative(fileData.slug!, c.slug!)}
              >
                <span class={`clue-num status-${status}`}>{String(c.frontmatter?.number)}</span>
                {c.frontmatter?.title}
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

ClueSiblings.css = style
export default (() => ClueSiblings) satisfies QuartzComponentConstructor
