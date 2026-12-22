# RADIOS-Ai

AI-assisted radiology preliminary reporting & film documentation workspace prototype built with React, TypeScript, and Vite.

[![Open Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Now-06b6d4?style=for-the-badge)](https://roshan8005.github.io/RADIOS-Ai/)

[![CI](https://github.com/Roshan8005/RADIOS-Ai/actions/workflows/ci.yml/badge.svg)](https://github.com/Roshan8005/RADIOS-Ai/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/Roshan8005/RADIOS-Ai/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/Roshan8005/RADIOS-Ai/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Disclaimer:** RADIOS-Ai is an experimental UI/workflow prototype for clinical decision-support exploration and educational use only. It is **not** a certified medical or diagnostic device; all findings must be reviewed and verified by a qualified radiologist.

## Why This Exists

Radiology reporting requires clarity, speed, and clinician control. RADIOS-Ai explores clean, responsive structured-reporting interfaces that keep the radiologist in full command of the final diagnostic report with zero browser PII storage.

## What Works Today

**Status:** Beta / Prototype ([Live Demo](https://roshan8005.github.io/RADIOS-Ai/))

- React 19 + TypeScript + Tailwind CSS v4 frontend (`src/`) with sample X-ray/MRI film presets, contrast/inversion film viewer, structured preliminary report draft, and printable A4 film export.
- Clean TypeScript typecheck (`npm run lint`) and production Vite bundle (`npm run build`).
- Automated GitHub Actions `CI` and `Deploy Pages`.

## Quick Start

```bash
git clone https://github.com/Roshan8005/RADIOS-Ai.git
cd RADIOS-Ai
npm ci
cp .env.example .env   # optional, only if testing Express/Gemini server routes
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
