async function initSheetSearch() {
  const portals = document.querySelectorAll(".sheet-search-portal.uninitialized")
  const SPREADSHEET_ID = "1s48TXWXYb2qHvMHF5OBeYHStIdjH0_nPMd3HaIziiyY"

  for (const portal of portals) {
    const requestedSheets = JSON.parse(portal.getAttribute("data-sheets") || "[]")
    const input = portal.querySelector(".sheet-search-input") as HTMLInputElement
    const resultsList = portal.querySelector(".sheet-results-list") as HTMLElement
    
    let combinedData: any[] = []

    // 1. Helper function for custom formatting (@user: -> bold)
    const formatMessage = (text: string) => {
      if (!text) return ""
      return text
        .toString()
        // Escape HTML to prevent injection
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        // Apply your custom rule: bold @names ending in colon
        .replace(/(@[a-zA-Z0-9._]+:)/g, "<strong>$1</strong>")
    }

    console.log(`[SheetSearch] Initializing for:`, requestedSheets)

    try {
      // 2. Fetch all requested sheets in parallel
      const fetchPromises = requestedSheets.map(async (sheetName: string) => {
        const url = `https://opensheet.elk.sh/${SPREADSHEET_ID}/${encodeURIComponent(sheetName)}`
        const response = await fetch(url)
        if (!response.ok) throw new Error(`Failed to fetch sheet: ${sheetName}`)
        const data = await response.json()
        
        // Map OpenSheet's JSON (Keys match your headers) to our internal format
        return data.map((item: any) => ({
          message: item.Message || item.Transcript || "",
          id: item.Id || "",
          link: item.Link || "",
          sourceSheet: sheetName
        }))
      })

      const allResults = await Promise.all(fetchPromises)
      combinedData = allResults.flat()
      console.log(`[SheetSearch] Total records loaded: ${combinedData.length}`)
    } catch (e) {
      console.error(`[SheetSearch] Fetch Error:`, e)
      resultsList.innerHTML = `<p class="search-error">Failed to load database. Check console for details.</p>`
    }

    // 3. Live Search Logic
    input.addEventListener("input", (e) => {
      const term = (e.target as HTMLInputElement).value.toLowerCase().trim()
      resultsList.innerHTML = ""
      
      if (term.length < 2) {
        resultsList.innerHTML = `<p class="search-hint">Type at least 2 characters...</p>`
        return
      }

      const matches = combinedData.filter(item => 
        item.message.toString().toLowerCase().includes(term) || 
        item.id.toString().toLowerCase().includes(term)
      )

      if (matches.length === 0) {
        resultsList.innerHTML = `<p class="search-hint">No matches found for "${term}"</p>`
        return
      }

      matches.forEach(match => {
        const resultItem = document.createElement("div")
        const sheetClass = match.sourceSheet.toLowerCase().replace(/\s+/g, '-')
        resultItem.className = `sheet-result-item sheet-${sheetClass}`
        resultItem.setAttribute("data-sheet", match.sourceSheet)
        
        // Apply our custom formatting logic
        const formattedMessage = formatMessage(match.message)

        resultItem.innerHTML = `
          <a href="${match.link || '#'}" target="_blank" class="result-card">
            <div class="result-meta">
              <span class="result-id">#${match.id}</span>
              <span class="result-tag">${match.sourceSheet}</span>
            </div>
            <div class="result-content">${formattedMessage}</div>
          </a>
        `
        resultsList.appendChild(resultItem)
      })
    })

    // Mark as initialized so it doesn't run again on the same element
    portal.classList.remove("uninitialized")
  }
}

// Quartz SPA navigation support
document.addEventListener("nav", initSheetSearch)
// Fallback for direct page loads
window.addEventListener("load", initSheetSearch)
// Immediate execution if script loads late
initSheetSearch()