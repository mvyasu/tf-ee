import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative, slugifyFilePath, FilePath } from "../util/path"
import { imageUrl, isArtwork, isClue } from "./clues"
import { getDate, Date as DateView } from "./Date"
import style from "./styles/home.scss"

type Card = { title: string; link: string; text?: string; image?: string; cta?: string }

// Home page top: banner, intro, entry cards and recently updated pages.
// Cards come from the `cards` list in content/index.md frontmatter.
const HomeCards: QuartzComponent = ({ fileData, allFiles, cfg }: QuartzComponentProps) => {
  if (fileData.slug !== "index") return null
  const fm = (fileData.frontmatter ?? {}) as Record<string, any>
  const here = fileData.slug as FullSlug
  const cards = ((fm.cards as Card[] | undefined) ?? []).filter((c) => c && c.title)
  const clues = allFiles.filter(isClue)
  const unsolved = clues.filter((c) => c.frontmatter?.status === "unsolved").length

  const toSlug = (link: string) =>
    link.startsWith("#") || /^https?:/.test(link)
      ? link
      : resolveRelative(here, slugifyFilePath((link.replace(/\/$/, "") + ".md") as FilePath))

  const recent = allFiles
    .filter(
      (f) => f.slug !== "index" && (isArtwork(f) || f.slug?.endsWith("/index")) && getDate(cfg, f),
    )
    .sort((a, b) => getDate(cfg, b)!.getTime() - getDate(cfg, a)!.getTime())
    .slice(0, 5)

  return (
    <div class="home">
      {fm.banner && <img class="home-banner" src={imageUrl(here, fm.banner)} alt="" />}
      {fm.heading && <h1 class="home-heading">{String(fm.heading)}</h1>}
      {fm.intro && <p class="home-intro">{String(fm.intro)}</p>}
      {cards.length > 0 && (
        <div class="home-cards">
          {cards.map((c) => {
            const img = c.image ? imageUrl(here, c.image) : undefined
            const isWhoop = c.title.toLowerCase().includes("big whoop")
            return (
              <a class="home-card internal" href={toSlug(c.link)}>
                <div class="home-card-img">
                  {img ? <img src={img} alt="" loading="lazy" /> : null}
                </div>
                <div class="home-card-body">
                  <span class="home-card-title">{c.title}</span>
                  {c.text && <span>{c.text}</span>}
                  {isWhoop && clues.length > 0 && (
                    <span class="home-card-meta">
                      {clues.length} clues, {unsolved} unsolved
                    </span>
                  )}
                  {c.cta && <span class="home-card-cta">{c.cta}</span>}
                </div>
              </a>
            )
          })}
        </div>
      )}
      {recent.length > 0 && (
        <div class="home-recent">
          <h2>Recently updated</h2>
          <ul>
            {recent.map((f) => (
              <li>
                <span class="home-recent-date">
                  <DateView date={getDate(cfg, f)!} locale={cfg.locale} />
                </span>
                <a class="internal" href={resolveRelative(here, f.slug!)}>
                  {f.frontmatter?.title}
                </a>
                <span class="home-recent-kind">{isArtwork(f) ? "Artwork" : "Page"}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

HomeCards.css = style
export default (() => HomeCards) satisfies QuartzComponentConstructor
