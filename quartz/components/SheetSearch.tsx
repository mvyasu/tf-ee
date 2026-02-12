import { QuartzComponentConstructor, QuartzComponentProps } from "./types"
// @ts-ignore: This tells Quartz to load the raw string content of the script
import script from "./scripts/sheetsearch.inline"

function SearchSheetsComponent({ displayClass }: QuartzComponentProps) {
  return (
    <div class={`sheet-search-portal uninitialized ${displayClass ?? ""}`}>
      {/* Note: The Transformer creates the portal for markdown blocks, 
          but this component allows you to put a search bar in the sidebar/layout too */}
      <div class="search-bar-wrapper">
        <input type="text" class="sheet-search-input" placeholder="Search Database..." />
      </div>
      <div class="sheet-results-list"></div>
    </div>
  )
}

const SearchSheets: QuartzComponentConstructor = () => {
  return SearchSheetsComponent
}

// CRITICAL: Quartz expects a string here. 
// Using the @ts-ignore import above usually handles this in Quartz's build system.
SearchSheets.afterDOMLoaded = script

export default () => SearchSheets