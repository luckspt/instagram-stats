# Instagram Activity Analyzer

A modern Vue 3 + TypeScript application for analyzing and visualizing Instagram activity exports. **All processing is done locally in your browser** - your data never leaves your device.

## Features

- 🔒 **100% Private** - All processing happens locally in your browser
- 🎨 Beautiful, animated visualizations
- 📊 Interactive charts with Apache ECharts
- 📱 Fully responsive design
- ⚡ Fast and lightweight with Vite
- 📈 Comprehensive statistics including:
  - Message counts and activity patterns
  - Response time analysis
  - Emoji and word frequency
  - Chat streaks and predictions
  - Activity heatmaps

## Tech Stack

- **Vue 3** with Composition API
- **TypeScript** for type safety
- **Vite** for fast development
- **Tailwind CSS** for styling
- **Apache ECharts** + vue-echarts for charts
- **Lucide Icons** for beautiful icons
- **shadcn-vue** inspired components

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## How to Use

1. Download your Instagram data (messages):

- Open Instagram and request your data (Settings → Security → Download Data)
- When you receive the ZIP file by email, download it to your computer
- Upload the ZIP here (the app will stream and parse messages)

2. Open the application and upload your chat export file
3. Explore your chat statistics!

## Project Structure

```
frontend/
├── public/
│   └── instagram.svg
├── src/
│   ├── assets/
│   │   └── index.css          # Global styles & Tailwind
│   ├── components/
│   │   ├── ui/                # Reusable UI components
│   │   │   ├── Button.vue
│   │   │   ├── Card.vue
│   │   │   ├── Progress.vue
│   │   │   └── ...
│   │   ├── charts/            # Chart components
│   │   │   ├── HourlyChart.vue
│   │   │   ├── ActivityHeatmap.vue
│   │   │   └── ...
│   │   └── stats/             # Statistics display components
│   │       ├── OverviewStats.vue
│   │       ├── PersonBreakdown.vue
│   │       └── ...
│   ├── composables/
│   │   └── useAnalysis.ts     # Analysis state management
│   ├── lib/
│   │   └── utils.ts           # Utility functions
│   ├── services/              # Chat parsing & analysis
│   │   ├── parser.ts          # Parsers (WhatsApp + Instagram)
│   │   ├── analyzer.ts        # Statistical analysis
│   │   └── index.ts
│   ├── types/
│   │   └── index.ts           # TypeScript types
│   ├── views/
│   │   ├── HomeView.vue       # Upload page
│   │   └── AnalysisView.vue   # Results page
│   ├── App.vue
│   └── main.ts
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
