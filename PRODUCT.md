# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students on the BSc (Hons) Artificial Intelligence and Data Science course at IIT, which RGU awards. They enter grades as results come out, often on a phone, and want to know where they stand and what they still need.

## Product Purpose

It works out a GPA from module grades and credits, shows the honours class so far, and helps students plan. They can set a target GPA, try out grades without saving them, see which Year 4 grades lead to each honours class, and keep track of deadlines.

## Positioning

It already knows this course: every module, its credits, the electives, how each module is assessed, and RGU Regulation A4 for honours.

## Operating Context

- Grades stay in the browser's storage. There are no accounts and there is no server.
- It works offline after the first visit, and can be installed.
- Grades move to another device through a link or a backup file.
- Results can be saved as a picture or printed.

## Capabilities and Constraints

- The GPA is unofficial, and the page must say so. RGU doesn't publish a GPA scale, so the points can be changed.
- Module facts come from RGU's course page through `scripts/fetch-modules.mjs`. Never write them by hand.
- Every feature must work in Chromium, Gecko and WebKit.
- Pushing to `main` publishes the site.

## Brand Commitments

The logo, colours and type are in `brand/`. Don't use RGU's or IIT's logos, because the site isn't theirs.

## Accessibility

Text meets WCAG AA contrast in light and dark. Controls are at least 44px tall to touch, everything works from a keyboard, and reduced motion is respected.
