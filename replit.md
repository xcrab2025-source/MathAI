# MathsAI (一诺探数 Math)

A Chinese middle-school + high-school math learning companion built as an Expo mobile app inside this pnpm monorepo.

## Artifacts

- `artifacts/MathsAI` — Expo mobile app, slug `mathsai`, preview path `/`.
- `artifacts/api-server` — placeholder API server (not used by MathsAI).
- `artifacts/mockup-sandbox` — design canvas (not used by MathsAI).

## MathsAI structure

- `app/(tabs)/` — five tabs: Home, Textbook sync, Knowledge graph, Photo solver, Profile.
- `app/chapter/[id].tsx` — chapter detail with mind-map and key points.
- `app/topic/[id].tsx` — topic-breakthrough report (table + thinking chain + layered drills).
- `app/diagnosis.tsx`, `app/plotter.tsx`, `app/paper.tsx`, `app/recommend.tsx` — feature screens.
- `data/seed.ts` + `data/store.ts` — seed content + AsyncStorage-backed app state.
- `components/` — `MindMap`, `Charts`, `QuestionCard`, `Plot2D`, `MathText`, `StarRating`, `SectionHeader`.
- `utils/plot.ts` — small safe expression compiler used by the function plotter.

## Persistence

All state is local — AsyncStorage via `data/store.ts`. There is no backend.

## Theme

Pastel lavender / sky / mint / peach palette in `constants/colors.ts`, accessed via `useColors()`.
Inter font (loaded by the scaffold) for Latin glyphs; CJK falls back to the system font.
