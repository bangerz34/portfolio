---
name: Executive Precision
colors:
  surface: '#fcf8fb'
  surface-dim: '#dcd9dc'
  surface-bright: '#fcf8fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f5'
  surface-container: '#f0edef'
  surface-container-high: '#eae7ea'
  surface-container-highest: '#e4e2e4'
  on-surface: '#1b1b1d'
  on-surface-variant: '#414753'
  inverse-surface: '#303032'
  inverse-on-surface: '#f3f0f2'
  outline: '#717785'
  outline-variant: '#c1c6d6'
  surface-tint: '#005cbb'
  primary: '#0059b5'
  on-primary: '#ffffff'
  primary-container: '#0071e3'
  on-primary-container: '#fcfbff'
  inverse-primary: '#abc7ff'
  secondary: '#5e5e63'
  on-secondary: '#ffffff'
  secondary-container: '#e0dfe4'
  on-secondary-container: '#626267'
  tertiary: '#9b3f00'
  on-tertiary: '#ffffff'
  tertiary-container: '#c25100'
  on-tertiary-container: '#fffaf9'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d7e2ff'
  primary-fixed-dim: '#abc7ff'
  on-primary-fixed: '#001b3f'
  on-primary-fixed-variant: '#00458f'
  secondary-fixed: '#e3e2e7'
  secondary-fixed-dim: '#c7c6cb'
  on-secondary-fixed: '#1a1b1f'
  on-secondary-fixed-variant: '#46464b'
  tertiary-fixed: '#ffdbcb'
  tertiary-fixed-dim: '#ffb693'
  on-tertiary-fixed: '#341000'
  on-tertiary-fixed-variant: '#7a3000'
  background: '#fcf8fb'
  on-background: '#1b1b1d'
  surface-variant: '#e4e2e4'
typography:
  display:
    fontFamily: Geist
    fontSize: 56px
    fontWeight: '600'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-mobile:
    fontFamily: Geist
    fontSize: 36px
    fontWeight: '600'
    lineHeight: 42px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Geist
    fontSize: 40px
    fontWeight: '600'
    lineHeight: 48px
    letterSpacing: -0.025em
  headline-lg-mobile:
    fontFamily: Geist
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Geist
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Geist
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Geist
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  label-md:
    fontFamily: Geist
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Geist
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.04em
  stat-metric:
    fontFamily: Geist
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 52px
    letterSpacing: -0.03em
  stat-metric-mobile:
    fontFamily: Geist
    fontSize: 36px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
  space-2xl: 4rem
  space-3xl: 6rem
---

## Brand & Style
The design system reflects quiet luxury, technological rigor, and strategic authority. Tailored for executive-level positioning in growth and digital marketing, the interface avoids decorative excess, relying on razor-sharp typography, deliberate spacing, and meticulous micro-details. 

The aesthetic merges the spatial discipline of Apple with the technical sharpness of Linear and Vercel. Layouts communicate high-value outcomes through structured bento modules, data-rich metric displays, and crystalline visual rhythm. Interactions are subtle, instant, and frictionless, projecting competence, clarity, and seasoned leadership.

## Colors
The palette leverages a high-contrast monochromatic core punctured by an electric, functional blue accent.

- **Primary Light Canvas (`#FFFFFF`)**: Base for primary narratives, case studies, and primary text fields.
- **Secondary Surface (`#F5F5F7`)**: Used for bento card backgrounds, nested containers, and subtle spatial separation without hard division.
- **Dark Inverted Section (`#0A0A0A`)**: Reserved for high-impact signature callouts, deep-tech frameworks, or executive summaries. Inside dark zones, text scales to `#EDEDED` and secondary shifts to `#86868B`.
- **Text Tiers**: `#1D1D1F` provides high-contrast legibility for primary headers and data values. `#6E6E73` supports metadata, secondary copy, and supporting metrics.
- **Accent Blue (`#0071E3`)**: Restrained strictly to primary calls to action, focal KPI indicators, active navigational markers, and links. Never used as large background fills.
- **Border Utility (`#E5E5E7`)**: Hairline dividers defining card perimeters, input boundaries, and modular bento grids. In dark mode, borders switch to `#262626`.

## Typography
Typography is anchored entirely by **Geist** to maintain a cohesive, modern technical footprint. Tracking is tightened deliberately at display and headline scales to replicate the tight, engineered feel of modern product websites. 

Numerical figures in metrics and growth statistics must utilize tabular figures (`font-variant-numeric: tabular-nums`) to preserve alignment across dashboards, comparative timelines, and performance case study modules.

## Layout & Spacing
The layout adheres to a 12-column fluid grid locked inside a max container width of 1240px. Spacing follows a mathematical base-4 system with an emphasis on expansive vertical breathing room (`space-2xl` to `space-3xl`) between distinct narrative chapters.

- **Breakpoints**: 
  - Desktop: `1024px+` (12 columns, 24px gutters, 48px outer margins)
  - Tablet: `768px - 1023px` (8 columns, 20px gutters, 32px outer margins)
  - Mobile: `< 768px` (4 columns, 16px gutters, 20px outer margins)
- **Bento Logic**: Modules occupy 4, 6, 8, or 12 columns. Gaps between bento components are locked strictly to `1.5rem` (`space-lg`) on desktop and `1rem` (`space-md`) on mobile to ensure crisp, structural parity.

## Elevation & Depth
Depth is created through low-contrast surface contrast and razor-thin borders rather than deep or aggressive drop shadows.

- **Surface Tiers**: Base pages rest on `#FFFFFF`. Bento tiles and interactive containers use `#F5F5F7`. Floating overlays (such as sticky headers and modals) employ a `12px` frosted glass blur (`backdrop-filter: blur(12px)`) with an 80% opacity fill (`rgba(255, 255, 255, 0.8)`).
- **Hairline Outlines**: Every card and container is framed by a 1px solid border (`#E5E5E7`). Under dark surfaces, borders transition to `#262626`.
- **Micro-Shadows**: Only hover states and floating contextual menus utilize elevation shadows. Shadows are ambient, diffuse, and tinted neutral: `0 8px 30px rgba(0, 0, 0, 0.04)`.

## Shapes
A unified radius scale establishes an engineered balance between soft touch and structural precision:

- **Standard Bento Containers & Cards**: `rounded-xl` (24px / 1.5rem).
- **Buttons, Text Inputs, and Dropdowns**: `rounded-md` (8px / 0.5rem).
- **Tags, Micro-Pills, and Status Indicators**: Full rounded pill (`rounded-full` / 9999px).
- **Nested Inner Media / Charts**: Scaled down to `rounded-lg` (12px / 0.75rem) to maintain geometric concentricity with the parent card.

## Components

### Buttons
- **Primary**: Background `#0071E3`, text `#FFFFFF`, border none, height 40px, padding 0 20px. Font `label-md`. Hover: `#0077ED`. Active: scales down to `0.98`.
- **Secondary**: Background `#FFFFFF`, text `#1D1D1F`, border 1px solid `#E5E5E7`, height 40px, padding 0 20px. Hover: background `#F5F5F7`, border `#D2D2D7`.
- **Tertiary / Ghost**: Background transparent, text `#0071E3`, padding 0 12px. Hover: text `#0077ED`. Accompanied by micro arrow (`→`) icon with a 2px horizontal slide on hover.

### Bento Cards & Metric Display
- **Bento Modules**: Background `#F5F5F7`, border 1px solid `#E5E5E7`, border radius `1.5rem`, padding `2rem`.
- **KPI / Stat Block**: Label using `label-sm` in uppercase tracking (`+0.04em`) with color `#6E6E73`. The numerical value is rendered with `stat-metric` in `#1D1D1F`. Supporting context sits directly below in `body-md` at `#6E6E73`.

### Tags & Chips
- **Technology & Strategy Tags**: Monochromatic. Background `#FFFFFF` (or `#1C1C1E` in dark mode), border 1px solid `#E5E5E7`, radius `9999px`, padding `4px 12px`. Text styled with `label-sm`, color `#1D1D1F`. No color tints; purely structural and clean.

### Input Fields
- Single-line and textarea components feature a `#FFFFFF` fill, 1px solid border `#E5E5E7`, 8px radius, height 44px, and padding 0 14px. Focus state eliminates generic rings, applying a crisp 1px stroke in `#0071E3` with an ultra-subtle spread (`box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.15)`).

### Lists & Case Studies
- Line items are divided by a 1px border `#E5E5E7`. Padding of `1.25rem 0`. Titles in `headline-sm`, meta tags aligned to the right in `label-md` (`#6E6E73`). Row hover triggers subtle text color transition of the primary title to `#0071E3`.