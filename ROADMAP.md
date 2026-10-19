# Roadmap (terracore-page)

Last updated: 2026-10-19

Items for this repo. The product-wide roadmap, with the full description of each item, lives in
`terracore-docs` (`docs/roadmap-*.md`). This file only lists what changes here.

This repository is public: nothing listed here is announced as available. What the landing may claim
is defined by `src/utils/landing-alignment.test.ts`.

## Done

## Pending

## Later / scope decision pending

- [ ] **Cattle reproductive control.** Track the age of heifers to know when they are ready for service with the bull, plus the associated reproductive control. Does not exist in the product today. No landing change until it ships. No committed date.
- [ ] **More crop types.** Extend the available crop types with the highest-production ones in Colombia (the concrete list is still to be defined). Today `Crop.type` only admits plátano, cacao, maíz, café, hortalizas and otro (`dev` `c9d858f5`), so crops such as yuca or maracuyá only fit in "otro". No committed date.
