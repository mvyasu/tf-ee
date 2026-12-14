// Search and filters for the easter egg tables on the home page
function setupEggTable() {
  const bar = document.getElementById("egg-filter") as HTMLDivElement | null
  if (!bar) return
  const tables = Array.from(document.querySelectorAll<HTMLTableElement>("article table"))
  if (tables.length === 0) return

  // put the filter bar right above the first table's section heading
  const first = tables[0]
  let anchor: Element = first.closest(".table-container") ?? first
  const prev = anchor.previousElementSibling
  if (prev && /^H[1-6]$/.test(prev.tagName)) anchor = prev
  anchor.parentElement?.insertBefore(bar, anchor)
  bar.hidden = false

  const q = bar.querySelector<HTMLInputElement>(".egg-q")!
  const map = bar.querySelector<HTMLSelectElement>(".egg-map")!
  const status = bar.querySelector<HTMLSelectElement>(".egg-status")!
  const count = bar.querySelector<HTMLSpanElement>(".egg-count")!

  type Row = { el: HTMLTableRowElement; text: string; maps: string[]; status: string }
  const rows: Row[] = []
  const allMaps = new Set<string>()
  for (const t of tables) {
    const heads = Array.from(t.querySelectorAll("thead th")).map(
      (th) => th.textContent?.trim().toLowerCase() ?? "",
    )
    const mapCol = heads.findIndex((h) => h.includes("map"))
    const statusCol = heads.findIndex((h) => h.includes("status"))
    for (const tr of Array.from(t.querySelectorAll<HTMLTableRowElement>("tbody tr"))) {
      const cells = Array.from(tr.children) as HTMLElement[]
      const mapCell = mapCol >= 0 ? cells[mapCol] : undefined
      const maps = mapCell
        ? (mapCell.innerText || mapCell.textContent || "")
            .split(/\n|•/)
            .map((m) => m.trim())
            .filter((m) => m && !/^(n\/a|unknown|all maps)$/i.test(m))
        : []
      maps.forEach((m) => allMaps.add(m))
      rows.push({
        el: tr,
        text: (tr.textContent ?? "").toLowerCase(),
        maps,
        status: statusCol >= 0 ? (cells[statusCol]?.textContent ?? "").trim() : "",
      })
    }
  }
  if (map.options.length <= 1) {
    for (const m of Array.from(allMaps).sort()) {
      const o = document.createElement("option")
      o.value = m
      o.textContent = m
      map.appendChild(o)
    }
  }

  const apply = () => {
    const term = q.value.trim().toLowerCase()
    let shown = 0
    for (const r of rows) {
      const ok =
        (!term || r.text.includes(term)) &&
        (!map.value || r.maps.includes(map.value)) &&
        (!status.value || r.status.includes(status.value))
      r.el.hidden = !ok
      if (ok) shown++
    }
    // hide a table (and its heading) when none of its rows match
    for (const t of tables) {
      const any = Array.from(t.querySelectorAll<HTMLTableRowElement>("tbody tr")).some(
        (r) => !r.hidden,
      )
      const box = (t.closest(".table-container") ?? t) as HTMLElement
      box.hidden = !any
      const head = box.previousElementSibling as HTMLElement | null
      if (head && /^H[1-6]$/.test(head.tagName)) head.hidden = !any
    }
    count.textContent =
      shown === rows.length ? `${rows.length} easter eggs` : `Showing ${shown} of ${rows.length}`
  }
  q.addEventListener("input", apply)
  map.addEventListener("change", apply)
  status.addEventListener("change", apply)
  window.addCleanup(() => {
    q.removeEventListener("input", apply)
    map.removeEventListener("change", apply)
    status.removeEventListener("change", apply)
  })
  apply()
}

document.addEventListener("nav", setupEggTable)
