---
name: GPA calculator
description: A degree on squared paper, coloured in one module at a time.
colors:
  marigold: "#f6b81a"
  marigold-tint: "#feedc2"
  marigold-tint-deep: "#fddf9b"
  bottle-green: "#0d4a3a"
  bottle-green-light: "#145a48"
  paper: "#ffffff"
  ink: "#1e1b15"
  ink-on-cover: "#573a04"
  ink-soft: "#58554f"
  rule: "#d9e4df"
  fail: "#b4312b"
  night-cover: "#0a2921"
  night-paper: "#103a2f"
  night-ink: "#f6f3e8"
  night-ink-soft: "#b3cdc3"
  night-fail: "#ff9d91"
typography:
  display:
    fontFamily: "Gabarito Variable, Gabarito Fallback, system-ui, sans-serif"
    fontSize: "clamp(5.5rem, 26vw, 10rem)"
    fontWeight: 800
    lineHeight: 0.82
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Gabarito Variable, Gabarito Fallback, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
  dialog-title:
    fontFamily: "Gabarito Variable, Gabarito Fallback, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
rounded:
  control: "6px"
components:
  button-primary:
    backgroundColor: "{colors.bottle-green}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    height: "2.75rem"
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "2.75rem"
  button-on-paper:
    backgroundColor: "{colors.marigold-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "2.75rem"
  grade-chosen:
    backgroundColor: "{colors.marigold}"
    textColor: "{colors.ink}"
    height: "2.75rem"
  grade-failed:
    backgroundColor: "{colors.fail}"
    textColor: "{colors.paper}"
    height: "2.75rem"
---

# Design

The tokens above are copied from the top of `src/styles.css`. If they differ, the stylesheet is right.

## Overview

The site is a maths exercise book. The page is its marigold cover, and the work is done on white sheets in bottle green ink. Four years of study are four squares of squared paper. A module is as wide as its credits and coloured in up to its grade points, so the GPA is simply the level of the colour.

That drawing is the one loud idea. Everything else is plain, because people come here to get something done.

## Colors

- **Marigold** is the cover, and it also means "graded". Don't use it for anything else on a sheet.
- **Bottle green** is for ink lines, the GPA's line, and the one main action in a group.
- **Red** means a failed or late thing, and nothing else. It always comes with a word or a letter.
- In dark mode the cover turns bottle green and the main action turns marigold. The brand guide's own dark palette is neutral black. The site uses green because black lost the exercise book.

## Typography

Gabarito does everything. Weight 800 is for results and headings, 600 for labels and buttons, 400 for reading. Numbers are tabular, so they don't move when they change.

## Layout

- Content is at most 75rem wide, with equal edges.
- The order is result, chart, tools, then deadlines and modules.
- From 64rem, deadlines sit beside the modules. Below 48rem, grades get a line of their own and dialogs come up from the bottom.

## Elevation & Depth

Sheets lie on the cover with one soft shadow. Nothing on a sheet has a shadow.

## Shapes

Sheets and controls have 6px corners. Squares on the chart and inside the grade picker have none.

## Components

- **Grade picker:** seven squares in a row. Choosing one colours it in, and choosing it again clears it. Every size is in `brand/drawings/module-row.html`.
- **Chart:** `GradeChart.tsx`. Dashed blocks show the average needed to reach the target.
- **Demo:** `src/demo/`. It's built from the page's own components, and plays once.

## Motion

- Motion shows cause and effect: a grade is chosen, its block rises, the line moves, and the digits roll.
- Only `transform` and `opacity` move. Changes on the page take 320ms or less.
- Closing with Escape is instant. With reduced motion, nothing moves.

## Do's and Don'ts

- Do say what a number means next to it.
- Do keep one main action in each group.
- Don't add gradients, sparkles, violet, or small labels above headings.
- Don't describe the GPA as official.
