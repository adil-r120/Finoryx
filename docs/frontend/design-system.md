# Finoryx — Design System

## Color Tokens (`src/styles/theme.css`)

| Token | Light Theme | Dark Theme |
| --- | --- | --- |
| `--bg-app` | `#F8FAFC` | `#090F1C` |
| `--bg-surface` | `#FFFFFF` | `#111C2E` |
| `--bg-sidebar` | `#0F172A` | `#0D1525` |
| `--text-primary` | `#0F172A` | `#F1F5F9` |
| `--text-secondary` | `#64748B` | `#A1AEC0` |
| `--border-subtle` | `#E2E8F0` | `#263449` |
| `--accent-emerald` | `#059669` | `#34D399` |

## Typography & Geometry
- **Font**: `Inter` with system sans-serif fallbacks; `tabular-nums` for financial balances.
- **Radii**: Controls (`10px`), Cards (`14px`), Panels (`16px`).
- **Dark Mode**: Supported via `light`, `dark`, and `system` preference (`ThemeContext`), persisted in `localStorage` (`midascore-theme`) with an inline `<head>` script in `index.html` to prevent initial load flicker.
