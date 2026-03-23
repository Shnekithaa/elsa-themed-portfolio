## Elsa Themed Portfolio

An immersive, cinematic developer portfolio inspired by icy fantasy aesthetics and built with React + Three.js.

This project combines interactive 3D scenes, shader-driven effects, and animated storytelling across five sections:

- Hero
- About
- Skills
- Projects
- Contact

## Demo

Production URL (Vercel):

- https://elsa-portfolio-beige.vercel.app

## Highlights

- Interactive 3D scenes powered by React Three Fiber
- Custom GLSL shaders (aurora, frost, iridescence, ice tunnel, water)
- Motion design with GSAP and spring-based interactions
- Themed custom cursors and particle systems
- Cinematic section transitions and atmospheric lighting
- Data-driven Skills and Projects sections for easy updates
- Stylized 3D Contact experience with floating glass panes

## Tech Stack

- React 19
- Vite 8
- Three.js
- @react-three/fiber
- @react-three/drei
- @react-three/postprocessing
- @react-spring/three and @react-spring/web
- GSAP
- GLSL via vite-plugin-glsl
- ESLint

## Repository Structure

This repository uses a nested app folder:

- `elsa-themed-portfolio/` (repo root)
- `elsa-themed-portfolio/elsa-portfolio/` (actual Vite app)

Run all frontend commands from `elsa-portfolio`.

## Getting Started

### 1) Clone

```bash
git clone https://github.com/Shnekithaa/elsa-themed-portfolio.git
cd elsa-themed-portfolio/elsa-portfolio
```

### 2) Install dependencies

```bash
npm install
```

### 3) Start development server

```bash
npm run dev
```

Open the local URL shown in the terminal (usually `http://localhost:5173`).

## Available Scripts

From `elsa-portfolio/`:

- `npm run dev` - Start dev server with HMR
- `npm run build` - Build production bundle
- `npm run preview` - Preview the production build locally
- `npm run lint` - Run ESLint checks

## Customization Guide

### Update project cards

Edit:

- `elsa-portfolio/src/components/Projects/projectsData.js`

### Update skill categories and proficiency

Edit:

- `elsa-portfolio/src/components/Skills/skillsData.js`

### Update section content and visuals

Main section composition lives in:

- `elsa-portfolio/src/App.jsx`

Section implementations live in:

- `elsa-portfolio/src/components/Hero/`
- `elsa-portfolio/src/components/About/`
- `elsa-portfolio/src/components/Skills/`
- `elsa-portfolio/src/components/Projects/`
- `elsa-portfolio/src/components/Contact/`

Shader files live in:

- `elsa-portfolio/src/shaders/`

## Deploying to Vercel

From `elsa-themed-portfolio/elsa-portfolio`:

```bash
npx vercel --prod
```

Vercel auto-detects Vite and builds with:

- Build command: `npm run build`
- Output directory: `dist`

## Notes

- Build may show chunk-size warnings due to heavy 3D and shader assets. This is expected for graphics-rich portfolio experiences.
- If you want to optimize further, add route-level or component-level code splitting for non-critical scenes.

## Author

Shnekithaa

## Acknowledgements

- Inspired by the visual language of winter fantasy environments
- Built with the Three.js and React Three Fiber ecosystem
