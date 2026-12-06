# Tributary

Visual-first desktop budgeting app built with Electron, React, TypeScript, and `d3-sankey`.

![Tributary](resources/screenshot.png)

## Features

- Interactive Sankey budget flow diagram with zoom, pan, and vertical node dragging
- Click any node or flow to edit amounts, colors, or add subcategories
- Auto-calculated remainder flows and over-budget deficit detection
- Multiple saved budgets/scenarios persisted locally as JSON
- Light & dark themes, percentage labels, and PNG (2x) / SVG / JSON export

## Development

```bash
npm install
npm run dev
```

## Scripts

```bash
npm run dev        # Start in development mode
npm run build      # Build main, preload, and renderer bundles
npm run typecheck  # TypeScript check
npm test           # Run unit tests
```
