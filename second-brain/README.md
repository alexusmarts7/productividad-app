# Second Brain

App de productividad personal (tareas, hábitos/rachas, castigos y recompensas, dashboard) construida con **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion** y **Recharts**.

## Qué se mejoró respecto al archivo original

- Se convirtió el componente suelto en un **proyecto Next.js completo** (App Router), listo para `vercel deploy`.
- Se añadió `'use client'` donde corresponde y se resolvieron problemas de **hidratación** (el reloj del dashboard ya no rompe el render servidor/cliente).
- El tipo `View` incluía rutas (`calendar`, `goals`, etc.) que no estaban declaradas y se forzaban con `as View`; ahora el tipo es correcto y ya no hay *casts* inseguros.
- Los IDs de tareas se generan con `crypto.randomUUID()` en lugar de `Math.random()`.
- Se agregó **persistencia en `localStorage`**: el estado (tareas, hábitos, tema, etc.) se guarda automáticamente y se recupera al recargar la página.
- Se corrigió el streak de hábitos para que nunca baje de 0, y el motivo de cada castigo ahora es un dato real (`reason`) en vez de un texto fijo en el JSX.
- Se agregaron mejoras de accesibilidad: `aria-label`, `aria-current`, estados `focus-visible`, `type="button"` explícito en todos los botones.
- Soporte para `prefers-reduced-motion` y metadatos (`title`, `description`, `theme-color`, favicon) para producción.
- Código dividido en una estructura estándar de Next.js (`app/`, `components/`) en vez de un único archivo.

## Requisitos

- Node.js 18.18 o superior
- npm, pnpm o yarn

## Desarrollo local

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Desplegar en Vercel

### Opción A — Vercel CLI (más rápida)

```bash
npm install -g vercel
vercel
```

Sigue las instrucciones en pantalla (crea un proyecto nuevo, acepta los valores por defecto de Next.js) y luego ejecuta `vercel --prod` para el despliegue de producción.

### Opción B — Desde GitHub

1. Sube esta carpeta a un repositorio de GitHub (o GitLab/Bitbucket):
   ```bash
   git init
   git add .
   git commit -m "Second Brain app"
   git branch -M main
   git remote add origin <URL_DE_TU_REPO>
   git push -u origin main
   ```
2. Entra a [vercel.com/new](https://vercel.com/new), importa el repositorio.
3. Vercel detecta automáticamente que es un proyecto **Next.js**: no necesitas cambiar ningún ajuste de build (`next build`) ni de output.
4. Haz clic en **Deploy**.

No se requieren variables de entorno para esta app.

## Estructura del proyecto

```
second-brain/
├── app/
│   ├── layout.tsx      # Layout raíz + metadata
│   ├── page.tsx         # Página principal
│   ├── globals.css      # Tailwind + estilos globales
│   └── favicon.svg
├── components/
│   └── SecondBrain.tsx  # Toda la lógica y UI de la app
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.mjs
```
