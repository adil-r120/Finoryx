# Responsive Design & Accessibility

- **Desktop (`>= 1024px`)**: Sticky collapsible sidebar (`256px` expanded / `76px` collapsed), sticky topbar (`64px`), split-screen auth layout.
- **Tablet & Mobile (`< 1024px`)**: Off-canvas navigation drawer (`MobileNavigation.tsx`) with backdrop, `Escape` key close, and focus management; single-column auth forms with `>= 44px` touch targets.
- **Accessibility**: Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`), skip-to-content link, `aria-invalid`/`aria-describedby` form errors, `prefers-reduced-motion` support, and visible focus rings.
