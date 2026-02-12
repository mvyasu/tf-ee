import { QuartzTransformerPlugin } from "../types"
import { Root } from "mdast"
import { visit } from "unist-util-visit"

export const SheetSearch: QuartzTransformerPlugin = () => {
  return {
    name: "SheetSearch",
    markdownPlugins() {
      return [
        () => (tree: Root) => {
          visit(tree, "code", (node, index, parent) => {
            if (node.lang === "search" && parent && typeof index === "number") {
              // 1. Check the meta line AND the block body for the { "sheet" } pattern
              const contentToSearch = (node.meta || "") + " " + (node.value || "")
              const rawMatch = contentToSearch.match(/\{(.*)\}/)
              
              const sheets = rawMatch 
                ? rawMatch[1].split(",").map(s => s.replace(/['" ]/g, "")) 
                : ["Sheet1"]

              console.log(`[SheetSearch Transformer] Found sheets:`, sheets)

              const resultNode: any = {
                type: "html",
                value: `
                <div class="sheet-search-portal uninitialized" data-sheets='${JSON.stringify(sheets)}'>
                  <div class="search-bar-wrapper">
                    <input type="text" class="sheet-search-input" placeholder="Search ${sheets.join(", ")}..." />
                  </div>
                  <div class="sheet-results-list"></div>
                </div>`
              }
              parent.children.splice(index, 1, resultNode)
            }
          })
        },
      ]
    },
  }
}