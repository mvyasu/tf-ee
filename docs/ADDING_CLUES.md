# Adding an artwork and its clues

Every artwork is documented the same way, so the site looks consistent and most of the work can be done by Claude, leaving you to review a pull request.

## What gets made for each artwork

| Piece | Where it goes |
| --- | --- |
| Original image | Linked from THE FINALS Wiki (not re-uploaded) |
| Annotated image | imgbb, drawn by `scripts/annotate.py` from `annotations/<ARTWORK>.json` |
| Steps image for each clue | imgbb, saved by the same `annotate.py` run |
| Artwork page | `content/The Big Whoop/tfee-level<N>/<file name>.md`, from `templates/artwork.md` |
| One page per clue | `content/The Big Whoop/tfee-level<N>/clues/<ARTWORK>/<artwork>-<NN>-<name>.md`, from `templates/clue.md` |

No images go in the repository.

## Steps

1. **Collect.** Get the original file from Embark's post (or THE FINALS Wiki), the Discord thread link, and the clues already known (the wiki, the thread, pinned messages).
2. **Find and place the clues.** Boost levels and contrast to find each clue, and write its number, label and box into `annotations/<ARTWORK>.json`. Clue numbers on the image must match `number` on the clue pages.
3. **Draw the annotated image.**
   ```
   python3 scripts/annotate.py annotations/POWERIS.json original.jpg annotated.jpg steps/
   ```
   Every annotated image gets the same look: each clue's decoded view is pasted right over the spot where it is, framed in yellow, with its number in a yellow circle and a short label saying what it reads as. The file name is drawn only when it is itself a clue (`file_name_clue` in the JSON). Tiny clues also get a bigger zoom beside them. Each mark picks how it is decoded (`stretch`, `local`, `highpass`, ...) and which colour channel shows it best.
4. **Steps images** come out of the same run, one per clue, in `steps/`.
5. **Upload, only once the images are approved.**
   ```
   IMGBB_API_KEY=... NODE_USE_ENV_PROXY=1 node scripts/imgbb-upload.mjs annotated.jpg steps/*.png
   ```
   Then add the uploads to the artwork's album on imgbb.com (the API can't do albums). It prints the URL of each file to put in the pages, and records each upload in `annotations/uploads.json`, so a file that has not changed is never uploaded twice. Official artwork is not uploaded: link the wiki's copy. Never commit the key. (`NODE_USE_ENV_PROXY=1` is only needed behind a proxy.)
6. **Write the pages** from the templates. Until the images are uploaded, leave `ANNOTATED_IMAGE_URL` and a steps-image comment in their place, and share the image files for review. Status is one of `unsolved`, `deciphered`, `mostly-solved` or `solved`. Anything uncertain gets a `> [!note] Needs a check` callout, so a reviewer can find it.
7. **Open a pull request.** You review the annotated image, the clue list and the "Needs a check" notes, then merge.

## Statuses

- **unsolved**: found, but nobody knows what it says.
- **deciphered**: we know what it says, but not yet what it leads to.
- **mostly-solved**: we know what it leads to, with some gaps.
- **solved**: fully worked out.
