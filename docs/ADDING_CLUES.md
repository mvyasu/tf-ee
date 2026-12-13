# Adding an artwork and its clues

Every artwork is documented the same way, so the site looks consistent and most of the work can be done by Claude, leaving you to review a pull request.

## What gets made for each artwork

| Piece | Where it goes |
| --- | --- |
| Original image | R2: `level-<N>/<artwork>/` |
| Annotated image | R2, drawn by `scripts/annotate.py` from `annotations/<ARTWORK>.json` |
| Steps image for each clue | R2, same folder |
| Artwork page | `content/The Big Whoop/tfee-level<N>/<file name>.md`, from `templates/artwork.md` |
| One page per clue | `content/The Big Whoop/tfee-level<N>/clues/<ARTWORK>/<artwork>-<NN>-<name>.md`, from `templates/clue.md` |

No images go in the repository.

## Steps

1. **Collect.** Get the original file from Embark's post (or THE FINALS Wiki), the Discord thread link, and the clues already known (the wiki, the thread, pinned messages).
2. **Find and place the clues.** Boost levels and contrast to find each clue, and write its number, label and box into `annotations/<ARTWORK>.json`. Clue numbers on the image must match `number` on the clue pages.
3. **Draw the annotated image.**
   ```
   python3 scripts/annotate.py annotations/POWERIS.json original.jpg annotated.jpg
   ```
   All annotated images use the same yellow boxes, numbered circles and black label tags.
4. **Make a steps image for each clue**: a zoomed, contrast-boosted crop that shows the clue clearly.
5. **Upload.**
   ```
   node scripts/r2-upload.mjs level-3/poweris original.jpg annotated.jpg Steps_*.png
   ```
   It prints the public URL of each file to put in the pages.
6. **Write the pages** from the templates. Status is one of `unsolved`, `deciphered`, `mostly-solved` or `solved`. Anything uncertain gets a `> [!note] Needs a check` callout, so a reviewer can find it.
7. **Open a pull request.** You review the annotated image, the clue list and the "Needs a check" notes, then merge.

## Statuses

- **unsolved**: found, but nobody knows what it says.
- **deciphered**: we know what it says, but not yet what it leads to.
- **mostly-solved**: we know what it leads to, with some gaps.
- **solved**: fully worked out.
