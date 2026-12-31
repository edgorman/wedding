# Artwork

Every picture on the site is a file in this folder. To replace one, **save the new drawing with exactly the same file name** over the old one (or add it next to it). Nothing else needs to change: the site looks files up by name.

- **Formats:** `.svg`, `.png`, `.webp` or `.jpg`. If a name exists in several, the order is png, webp, jpg, svg.
- **PNGs:** use a transparent background, and draw at about 3x the size shown below so it stays sharp on phones.
- **Keep the proportions** in the table, or the picture sits differently on the page.

| File | What | Shown at | Proportions (width x height) |
| --- | --- | --- | --- |
| `hero/church-0.webp` | Katie's watercolour of the church, at the top. | up to 680px wide | 1010 x 940 |
| `hero/church-1.webp`, `church-2.webp` | The same painting, very slightly wobbled, for the flicker. | up to 680px wide | 1010 x 940 |
| `hero/gate-*.webp`, `road-*.webp`, `venue-*.webp` | The church gate, the road and Burrows Lea, three flicker frames each. | up to 680px wide | 1010 x 940 |
| `hero/bus-*.webp` | The bus with Dolly driving, on a transparent background, laid over the road. | up to 680px wide | 1010 x 940 |
| `hero/couple-gate.webp` | The bride and groom at the church, five frames across: three standing, then a step on each foot. | up to 80px wide | 255 x 354 per frame |
| `hero/couple-bus.webp` | The bride and groom holding the bus pole, four frames across. | up to 115px wide | 374 x 407 per frame |
| `hero/couple-venue.webp` | The groom spinning the bride, seven frames across: three at rest, then a quarter turn each. | up to 55px wide | 239 x 287 per frame |
| `footer/trees.webp` | The band of trees at the bottom. | up to 640px wide | 1010 x 295 |
| `dolly/sitting.webp` | Dolly sitting in the hero scenes: three flicker frames across, mouth closed in the top row and barking in the bottom one. | up to 175px wide | 332 x 355 per frame |
| `dolly/up-*.webp`, `run-*.webp` | Dolly side-on at the church gate: getting up, then running. | up to 110px wide | 690 x 500 |
| `dolly/bowing.webp` | Dolly beside the word "cake". | 82px wide | 496 x 449 |
| `dolly/peeking.webp` | Dolly's head over the RSVP card. | 140px wide | 459 x 286 |
| `dolly/gift-bow.webp` | Dolly with a red bow, under the gift list. | 180px wide | 438 x 470 |
| `dolly/sleeping.webp` | Dolly jumping by the trees at the bottom. | up to 190px wide | 464 x 487 |
| `paws/paw-0.webp` to `paw-3.webp` | The paw prints, used in turn. | 34px, 20px on phones | square |
| `washes/*.webp` | The watercolour wash behind each heading. | up to 380px wide | any wide shape |

## Changing Dolly

The four Dolly drawings below the hero are Katie's. Each is its own file and is used in one place, so they can be changed one at a time.

Save a new drawing as a PNG with a transparent background, about 1200px wide, under the same name (for example `dolly/sleeping.png`); a PNG wins over the `.webp` beside it. Trim the empty space around the dog, or she will look smaller on the page. The height follows the drawing, so it is never stretched. The red bow is part of `gift-bow`, so draw it in.

## Changing the hero

Tapping the painting plays through four scenes: the church, the church gate, the bus and Burrows Lea, then back to the church. Each picture has three near-identical frames, `-0` to `-2`, shown in turn for 0.7 seconds each. Replace all three together, or the scene jumps between old and new. Where Dolly sits in each scene and how she moves are set in `heroScenes.ts`.
