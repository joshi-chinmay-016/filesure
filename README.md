# FileSure — Financial Filing Intelligence

FileSure is a frontend-only financial filing intelligence platform that transforms raw corporate JSON filings into an evidence-based, auditable business report.

## Features

- **Runtime Validation & Resilience:** Validates raw filing payloads with Zod (`src/types/filing.ts`), isolating malformed records and preserving unrecognized filing types without crashing.
- **Deterministic Normalization (`src/services/dataNormalizer.ts`):**
  - Normalizes mixed date formats (`YYYY-MM-DD` and `DD/MM/YYYY`) into ISO `YYYY-MM-DD` with strict calendar validation.
  - Converts `rupees`, `lakhs`, and `crores` into INR for calculations while preserving original units.
  - Detects and deduplicates duplicate filing IDs (`S1081`) without discarding raw records.
  - Selects explicitly revised accounts (`S1171`) over superseded originals (`S1166`).
- **Financial Analysis (`src/services/financialAnalyzer.ts`):** Computes YoY revenue growth, net profit margins, missing-year gaps (`FY 2020–21` kept as `null`, never `0`), and configurable anomaly flags.
- **Narrative & Audit Findings (`src/services/insightGenerator.ts`):** Separates **Facts**, **Insights**, and **Unknowns**, flags chronological inconsistencies (e.g., loan repayment preceding registration), and retains full source filing traceability.
- **Multi-Page Workspace UI:** Editorial landing page with 3D-perspective dossier card and 6 dedicated inside pages (*Overview & Story*, *Financial Performance*, *Timeline & Corporate*, *Important Findings*, *Filing Explorer* with custom JSON tester, and *Methodology*).

## Tech Stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v4
- Recharts
- Zod
- Lucide React

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run lint
npm run build
npm run preview
```

## Deployment

This project builds to a static `dist/` directory and includes configuration for zero-config deployment:

- **Vercel:** Connect the repository (or run `npx vercel`) — `vercel.json` is configured for SPA routing.
- **Netlify:** Connect the repository (or run `npx netlify deploy --prod --dir=dist`) — `netlify.toml` sets `npm run build` and `dist` publish directory.
