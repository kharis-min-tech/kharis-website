# /life — the room

Companion to `BRAND.md`, which holds the site's colours, type and button rules. This file is
only about the Life page, because it is the one page on kharis.org that is not a page.

## Concept card

```
Idea:        You are standing inside a room hung with the church's own photographs, and you
             turn to look around it.
Metaphor:    A church hall after a service, with everything that happened this year still on
             the walls. You are in the middle of it, not walking past it.
Signature:   The dome. It turns slowly on its own; you drag to look around; a photograph you
             pick up comes off the wall and names itself.
Emotion:     Arriving somewhere that is already going on. Not a brochure: a room with people
             in it, and nobody is looking at you.
Motion verb: Turn. Everything here rotates or recedes. Nothing slides, nothing pops.
Screenshot:  The first frame: the dome of faces curving away on every side, "Step into life at
             Kharis" in the middle of it, the room already moving.
```

**Anchor.** Two facts about this church, not about galleries in general:

1. The photographs are almost all circles of people facing inward: a K-Group in a living
   room, a baptism pool, a prayer circle. A dome puts the visitor where those circles already
   point.
2. `shared/life-activities.ts` says the page "should not sort". So the dome has no chapters,
   no filters, no quadrants, no value headings. The football tournament hangs next to the
   fasting. That is the content, not an omission.

## What it replaced, and why

A rail of photographs flying towards a vanishing point on a white page. It was clean and it
was scenery: it moved on its own but could not be walked, nothing on it was named, and forty
per cent of the screen was empty white. The brief against it was "it just feels like thick
pictures floating in the air, kind of in empty space". None of it survives, including the
"Step inside" gate: dragging is stepping inside.

## The room

|                  |                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------- |
| Interior         | `#140A26`, with a purple radial at `rgba(99, 14, 212, 0.26)` behind it                       |
| Vignette         | `.life-dome::after`, closing the corners so it reads as a volume                             |
| Invitation scrim | `.life-dome::before`, two pools (centre and floor) that leave when the dome is turned        |
| Type             | Plus Jakarta Sans, as everywhere. Title 800, `-0.038em`, yellow `#FFDE59` on the second line |
| Corners          | Square, including the tiles and the opened photograph                                        |

The room is dark in both themes. A room has the light it has.

## Motion

One easing family: `cubic-bezier(0.16, 1, 0.3, 1)`.

| Moment    | What happens                                                    | Timing                 |
| --------- | --------------------------------------------------------------- | ---------------------- |
| Arrival   | The dome comes into focus from `scale(1.07)` and opacity 0      | 1100ms                 |
| The words | Masthead, then hint, rise 0.75rem a beat after the room         | 760ms at 420ms / 900ms |
| Idle      | The dome turns 2°/s, about one revolution every three minutes   | continuous             |
| Turning   | The masthead recedes: `blur(6px) scale(1.14)`, opacity 0        | 620 to 900ms           |
| Opening   | The tile leaves the wall and enlarges; the room blurs behind it | 420ms                  |
| The label | Name, line and "See more" rise under the photograph             | 520ms at 260ms         |

The idle turn is the one thing on the page that moves while nobody is doing anything. It is
there because a still picture of a room does not read as a room you can walk into: it shows
the thing moves before it asks anyone to move it. It yields to a drag, to that drag's inertia
and to an open photograph, and it stops when the tab is hidden or the dome is off screen.

## Who gets what

|                      |                                                            |
| -------------------- | ---------------------------------------------------------- |
| Wide pointer screens | The dome, with every activity hung in it                   |
| Phones and tablets   | `TouchWalkthrough`, a swipeable stack of the featured ones |
| Reduced motion       | The list. The idle turn is off, and so is the arrival      |
| No JS, crawlers      | The list, which is always in the markup                    |

## Engine

`src/vendor/reactbits/DomeGallery.tsx` — React Bits, MIT with Commons Clause, copyright (c)
2026 David Haz. The licence permits use and modification inside this site and forbids selling
or redistributing the component itself; the notice travels with the file. It carries three
Kharis changes, each marked in the file: `onOpen`, `onClose`, and `idleSpinDegPerSecond`.

`DomeStage.tsx` is the Kharis side of it: the tiles, the invitation, the label, and the rule
that identity travels on the image `src` so that `alt` can be real alt text.
