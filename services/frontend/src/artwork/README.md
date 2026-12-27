# Artwork

Every picture on the site is a file in this folder. To replace one, **save the new drawing with exactly the same file name** over the old one (or add it next to it). Nothing else needs to change: the site looks files up by name.

- **Formats:** `.svg`, `.png`, `.webp` or `.jpg`. If a name exists in several, the order is png, webp, jpg, svg.
- **PNGs:** use a transparent background, and draw at about 3x the size shown below so it stays sharp on phones.
- **Keep the proportions** in the table, or the picture sits differently on the page.

| File | What | Shown at | Proportions (width x height) |
| --- | --- | --- | --- |
| `hero/church.webp` | Katie's watercolour of the church, at the top. | up to 680px wide | 1010 x 940 |
| `footer/trees.webp` | The band of trees at the bottom. | up to 640px wide | 1010 x 295 |
| `dolly/bark.webp` | Dolly in front of the church, barking: 13 frames, five across. | up to 175px wide | 332 x 355 per frame |
| `dolly/bowing.webp` | Dolly beside the word "cake". | 82px wide | 496 x 449 |
| `dolly/peeking.webp` | Dolly's head over the RSVP card. | 140px wide | 459 x 286 |
| `dolly/gift-bow.webp` | Dolly with a red bow, under the gift list. | 180px wide | 438 x 470 |
| `dolly/sleeping.webp` | Dolly jumping by the trees at the bottom. | up to 190px wide | 464 x 487 |
| `paws/paw-0.webp` to `paw-3.webp` | The paw prints, used in turn. | 34px, 20px on phones | square |
| `washes/*.webp` | The watercolour wash behind each heading. | up to 380px wide | any wide shape |

## Changing Dolly

The five Dolly drawings are Katie's. Each is its own file and is used in one place, so they can be changed one at a time.

`dolly/bark.webp` is made from Katie's barking animation: a grid of equal-sized frames, five across, 100ms each, the first being Dolly at rest. She plays it once when the page loads and again when tapped. A new grid with a different frame count or size needs the matching numbers in `BarkingDolly.tsx`.

Save a new drawing as a PNG with a transparent background, about 1200px wide, under the same name (for example `dolly/sleeping.png`); a PNG wins over the `.webp` beside it. Trim the empty space around the dog, or she will look smaller on the page. The height follows the drawing, so it is never stretched. The red bow is part of `gift-bow`, so draw it in.
