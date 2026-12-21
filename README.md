# RADIOS-Ai

AI-assisted radiology reporting workspace built with React, TypeScript, and Vite.

[![CI](https://github.com/Roshan8005/RADIOS-Ai/actions/workflows/ci.yml/badge.svg)](https://github.com/Roshan8005/RADIOS-Ai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Why This Exists

Radiology reporting requires clarity, speed, and clinician control. RADIOS-Ai explores clean, responsive structured-reporting interfaces that keep the radiologist in full command of the final diagnostic report.

## What Works Today

**Status:** Beta / Active

- React 19 + TypeScript + Tailwind CSS v4 frontend (`src/`) with Express (`server.ts`) and `@google/genai` integration.
- Clean TypeScript typecheck (`npm run lint`) and production Vite bundle (`npm run build`).
- Automated GitHub Actions CI verifying `npm ci`, `npm run lint`, and `npm run build`.

## Quick Start

```bash
git clone https://github.com/Roshan8005/RADIOS-Ai.git
cd RADIOS-Ai
npm ci
cp .env.example .env   # add your own API key if testing AI features
npm run lint
npm run build
npm run dev
```

## Tech Stack & Roadmap

- **Tech Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Express
- **Roadmap:** Add unit/component tests, structured report templates, and local-model inference options.

## Author & License

Built by **Roshan Kumar Sah** (`@Roshan8005`) — Radiologist & Independent Open-Source Builder in Bengaluru, India.  
Portfolio: [https://roshan8005.github.io](https://roshan8005.github.io) · GitHub: [https://github.com/Roshan8005](https://github.com/Roshan8005)

Licensed under the [MIT License](LICENSE).
