# Cloud Incident Autopsy System - Design Guidelines

## Design Approach
**Hybrid System-Based with Cybersecurity Aesthetic**
- Foundation: Material Design principles for component structure
- Visual Treatment: Dark cyber-forensics theme with terminal/hacker aesthetic
- Inspiration: Security operations centers (SOCs), terminal interfaces, and threat intelligence platforms

## Core Design Elements

### Typography
- **Primary Font**: 'JetBrains Mono' or 'Fira Code' (monospace for code/log displays)
- **Secondary Font**: 'Inter' or 'Space Grotesk' (for headers and UI text)
- **Hierarchy**:
  - Hero/Logo: text-4xl to text-5xl, font-bold
  - Section Headers: text-2xl to text-3xl, font-semibold
  - Body Text: text-base, font-normal
  - Log/Data Display: text-sm, monospace
  - Small Labels: text-xs, uppercase tracking-wider

### Layout System
**Spacing Primitives**: Use Tailwind units of 2, 4, 6, 8, 12, 16, 20, 24
- Tight spacing: p-2, gap-2 (within components)
- Standard spacing: p-4, gap-4, m-4 (component padding)
- Section spacing: py-12, py-16 (vertical section gaps)
- Large spacing: py-20, py-24 (major section breaks)

### Component Library

**Navigation**
- Fixed top navbar with glassmorphism effect (backdrop-blur-md)
- Logo left-aligned with glowing effect
- Navigation items right-aligned: Dashboard, Upload, Cases, Reports
- Active state with neon underline indicator
- Mobile: Hamburger menu with slide-in drawer

**Dashboard Layout**
- Grid-based layout: 2-column on desktop (lg:grid-cols-2), single column mobile
- Card-based containers with dark background and subtle border glow
- Prominent stats cards in 4-column grid showing: Active Cases, Threats Detected, Reports Generated, Last Scan

**Upload Interface**
- Large drag-and-drop zone with animated dashed border
- File type indicators for AWS/Azure/GCP with provider logos
- Progress bar with neon glow during upload
- Multi-file upload queue with individual status indicators

**Visualization Components**
- Timeline Chart: Horizontal scrollable timeline with incident markers
- IAM Anomaly Graph: Network-style node graph with connecting lines
- Geo-IP Map: Dark map with glowing location pins
- Risk Meter: Circular gauge with color-coded zones (green→yellow→red)
- All charts use dark backgrounds with neon data points

**Data Tables**
- Striped rows with hover effects
- Monospace font for log entries and IDs
- Sortable columns with arrow indicators
- Action buttons (View, Export, Delete) aligned right
- Pagination at bottom

**Report Cards**
- Incident summary with severity badge (Critical/High/Medium/Low)
- Collapsible sections for different analysis types
- AI-generated insights in highlighted callout boxes
- Export to PDF button prominent at top-right

**Forms & Inputs**
- Dark input fields with neon blue border on focus
- Floating labels or placeholder text
- File upload buttons styled as primary CTAs
- Dropdown selectors with dark dropdown menus

**Buttons**
- Primary: Solid neon blue/green with hover glow
- Secondary: Outlined with neon border
- Danger: Red neon for delete actions
- Icon buttons for compact actions

**Footer**
- Fixed at page bottom, full-width
- Dark background slightly lighter than body
- Creator attribution centered with social links as icon buttons
- Links styled with neon hover effects
- Always visible on every page

### Visual Effects
- Card shadows: Subtle neon glow on borders
- Hover states: Increase glow intensity
- Loading states: Animated skeleton screens with pulse
- Data transitions: Smooth fade/slide animations (200-300ms)
- Chart animations: Staggered entrance for data points
- Background: Very subtle grid pattern or gradient overlay

### Responsive Breakpoints
- Mobile: Stack all multi-column layouts to single column
- Tablet (md): 2-column grids for dashboard cards
- Desktop (lg): Full multi-column layouts, side-by-side visualizations
- Container max-width: max-w-7xl for main content area

### Accessibility
- High contrast neon colors against dark backgrounds
- Focus indicators with visible outlines
- ARIA labels for all interactive elements
- Keyboard navigation support for all features
- Screen reader friendly chart descriptions

## Images
**Logo/Brand**: Create or use a shield icon with circuit board pattern, placed in navbar
**Hero Section**: Not applicable - this is a dashboard application, immediately show functional interface
**Provider Logos**: AWS, Azure, GCP official logos for file upload section (small, 24x24px icons)
**Empty States**: Illustrations for "No cases yet" or "Upload your first log file" states using cyber-themed iconography

## Critical Implementation Notes
- Dark background: Use near-black (#0a0e1a or similar), not pure black
- Neon accents: Cyan (#00f5ff) and lime green (#39ff14) as primary accent colors
- All interactive elements must have visible hover/focus states with glow effects
- Charts must be responsive and functional, not just decorative
- Footer must appear on every single page/route of the application