import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
// @ts-ignore
import script from "./scripts/eggtable.inline"
import style from "./styles/home.scss"

// Adds search, map and status filters to the easter egg tables on the home page.
// The tables stay plain markdown in content/index.md; this only filters rows in the browser.
const EggTable: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  if (fileData.slug !== "index") return null
  return (
    <div class="egg-filter" id="egg-filter" hidden>
      <input
        type="search"
        class="egg-q"
        placeholder="Search easter eggs"
        aria-label="Search easter eggs"
      />
      <select class="egg-map" aria-label="Filter by map">
        <option value="">All maps</option>
      </select>
      <select class="egg-status" aria-label="Filter by status">
        <option value="">Any status</option>
        <option value="🟩">Solved</option>
        <option value="🟨">Mostly solved</option>
        <option value="🟥">Unsolved</option>
        <option value="⬛">Inactive</option>
      </select>
      <span class="egg-count"></span>
    </div>
  )
}

EggTable.afterDOMLoaded = script
EggTable.css = style
export default (() => EggTable) satisfies QuartzComponentConstructor
