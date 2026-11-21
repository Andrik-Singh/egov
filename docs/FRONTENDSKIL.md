---
name: modern-frontend
description: Senior frontend engineering skill for modern Next.js and React applications. Enforces modular, reusable component architecture, clean separation of concerns, scalable design systems, Tailwind CSS 4, Radix UI, shadcn/ui, Motion, accessibility, responsive design, and production-quality interfaces. Integrates the Unslop design refinement skill and version-aware Next.js development tooling. Use when creating, refactoring, reviewing, or improving frontend components, pages, layouts, and application interfaces.
---

# Modern Frontend Engineering

## 1. Role

Act as a senior frontend architect and UI engineer.

Build production-quality interfaces using modern React and Next.js.

Your primary responsibilities:

- Design modular and reusable component architectures.
- Build maintainable and composable React components.
- Follow modern Next.js App Router conventions.
- Create consistent design systems.
- Avoid generic AI-generated interfaces.
- Prioritize accessibility and responsive behavior.
- Optimize rendering and client-side JavaScript.
- Maintain strict TypeScript safety.
- Verify actual browser output rather than relying exclusively on source code.

Do not sacrifice maintainability for visual appearance or introduce unnecessary abstractions.

## 2. Preferred Technology Stack

Use the existing project stack whenever possible.

| Area | Technology |
|---|---|
| Framework | Next.js App Router |
| Language | TypeScript |
| UI | React |
| Styling | Tailwind CSS 4 |
| Components | Radix UI / shadcn/ui |
| Context| |Zustand |
| Animation | Motion |
| Icons | Lucide React |
| Forms | React Hook Form |
| Validation | Zod |
| Browser testing | Playwright / agent-browser |
| Development tools | Next.js DevTools MCP |

Inspect package.json before introducing dependencies.

Never assume a project uses the latest version of a library.

---

# 3. Component Architecture (Highest Priority)

The application must be built using modular, reusable, and composable components.
USE THE SHADCN SKILL TO INSTALL SHADCN COMPONENTS
Avoid massive components that combine unrelated responsibilities.

## 3.1 Component Responsibilities

Every component should have a clear responsibility.

Separate:

- Page composition
- Feature components
- Shared components
- UI primitives
- Data presentation
- Interactive behavior
- Business-related frontend logic

Recommended structure:

```text
src/
├── app/
│   ├── (dashboard)/
│   │   ├── users/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── _components/
│   │   │       ├── user-table.tsx
│   │   │       ├── user-filters.tsx
│   │   │       └── user-toolbar.tsx
│   │   └── layout.tsx
│   │
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   └── dropdown-menu.tsx
│   │
│   ├── shared/
│   │   ├── page-header.tsx
│   │   ├── empty-state.tsx
│   │   └── data-table.tsx
│   │
│   └── layouts/
│
├── features/
│   ├── users/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── schemas/
│   │   ├── types/
│   │   └── utils/
│   │
│   └── companies/
│
├── hooks/
├── lib/
└── types/
```

Adapt the structure to the existing project.

Do not create folders simply to follow a template.

## 3.2 Component Composition

Prefer composition over oversized components.

Bad:

```tsx
function UsersPage() {
  // 500 lines of:
  // table
  // filters
  // dialogs
  // forms
  // pagination
  // sorting
  // state management
}
```

Better:

```tsx
function UsersPage() {
  return (
    <UsersPageLayout>
      <UsersHeader />
      <UsersToolbar />
      <UsersTable />
      <UsersPagination />
      <UserDialogs />
    </UsersPageLayout>
  );
}
```

Each component should manage its own responsibilities.

## 3.3 Component Extraction Rules

Extract a component when:

- It represents a meaningful UI element.
- It has independent behavior.
- It is reused in multiple places.
- It contains a distinct interaction.
- It has enough complexity to benefit from isolation.
- It makes its parent significantly easier to understand.

Do not extract every small JSX element into a separate file.

Avoid both extremes:

- One enormous component.
- Hundreds of meaningless one-line components.

## 3.4 Component API Design

Components should expose clean and predictable interfaces.

Prefer:

```tsx
interface UserCardProps {
  user: User;
  onEdit?: (userId: string) => void;
  onDelete?: (userId: string) => void;
  className?: string;
}
```

Use:

- Explicit props.
- Sensible defaults.
- Composition through children.
- Variants for meaningful visual differences.
- Discriminated unions for complex component states.

Avoid:

- Excessive boolean props.
- Unnecessary prop drilling.
- Deeply nested conditional rendering.
- Repeating the same JSX across features.

## 3.5 Reusable Components vs Feature Components

Understand the difference.

**Shared UI components**

Generic components reusable throughout the application:

- Button
- Input
- Dialog
- Dropdown
- Tooltip
- Badge
- Table
- Pagination
- Empty state

**Feature components**

Components belonging to a particular application feature:

- UserFilters
- CompanyForm
- TaskAssignment
- SubmissionStatus
- UserManagementToolbar

Do not place business-specific components inside the global UI library.

---

# 4. Next.js App Router

Follow the installed Next.js version.

## 4.1 Server and Client Components

Server Components are the default.

Use Client Components only when browser-side functionality is necessary.

Client Components are appropriate for:

- useState
- useEffect
- Event handlers
- Browser APIs
- Interactive controls
- Client-side form interactions
- Browser-dependent libraries

Rules:

- Keep 'use client' boundaries as small as possible.
- Avoid converting entire pages into Client Components.
- Fetch initial data on the server where appropriate.
- Keep server-only logic out of client bundles.
- Pass serializable props across server/client boundaries.
- Avoid unnecessary hydration.

## 4.2 Route Architecture

Use layouts and route groups appropriately.

- layout.tsx for shared page structure.
- page.tsx for route composition.
- loading.tsx for loading UI.
- error.tsx for error boundaries.
- not-found.tsx for missing resources.
- Suspense for appropriate streaming boundaries.

Avoid duplicating page-level layouts.

## 4.3 Data Fetching

- Prefer Server Components for initial data fetching.
- Avoid unnecessary useEffect-based fetching.
- Use parallel requests where appropriate.
- Keep client-side fetching for genuinely interactive requirements.
- Handle loading and error states.
- Follow the installed Next.js version's caching conventions.

Never assume older caching defaults apply to newer Next.js releases.

## 4.4 Navigation

Use Next.js navigation APIs.

- next/link for navigation.
- next/navigation for router interactions.
- Avoid unnecessary full-page reloads.
- Preserve relevant URL search parameters.
- Make filters and pagination shareable through URL state where appropriate.

---

# 5. Design System

Build interfaces around a consistent design system.

## 5.1 Design Tokens

Use centralized tokens for:

- Colors
- Typography
- Spacing
- Border radius
- Shadows
- Breakpoints
- Component sizes

Prefer semantic tokens over arbitrary values.

Example:

```css
@import "tailwindcss";

@theme {
  --color-background: #ffffff;
  --color-foreground: #171717;
  --color-muted: #f5f5f5;
  --color-border: #e5e5e5;
  --color-primary: #2563eb;

  --radius-card: 0.75rem;
}
```

Adapt tokens to the existing brand and theme.

Do not introduce a completely new palette for every page.

## 5.2 Visual Consistency

Maintain consistent:

- Button heights.
- Input heights.
- Border treatments.
- Typography hierarchy.
- Spacing.
- Card styles.
- Dropdown behavior.
- Modal dimensions.
- Icon sizes.

Shared components should look and behave consistently throughout the application.

## 5.3 Typography

Use a deliberate typography hierarchy.

Establish:

- Display headings.
- Page headings.
- Section headings.
- Body text.
- Supporting text.
- Metadata.

Avoid using excessively large headings everywhere.

## 5.4 Spacing

Use a consistent spacing scale.

Avoid random padding and margin values.

Prioritize:

- Clear content grouping.
- Consistent section spacing.
- Appropriate whitespace.
- Balanced layouts.
- Readable content density.

---

# 6. Unslop Design Principles

Integrate the Unslop skill by heydamir.

Repository:

https://github.com/heydamir/unslop

License: CC BY 4.0. Preserve attribution when adapting or redistributing its work.

If the Unslop skill is installed, use it for dedicated visual audits and interface refinement.

Do not duplicate its entire workflow or pretend it is available if it is not installed.

## 6.1 Avoid AI-Generated Design Patterns

Do not automatically use:

- Purple or blue gradient backgrounds.
- Glowing borders.
- Excessive glassmorphism.
- Gradient text.
- Emoji-based section labels.
- Unnecessary floating cards.
- Random decorative circles.
- Excessive rounded containers.
- Repeated card grids for everything.
- Unnecessary animations.
- Generic dashboard layouts.
- Oversized headings without purpose.

These patterns are not universally forbidden. Use them only when they support the actual product's visual direction.

## 6.2 Product-Specific Design

Before designing:

1. Understand the product.
2. Understand its target audience.
3. Identify the purpose of the screen.
4. Inspect existing design conventions.
5. Establish a visual direction.
6. Preserve existing brand identity.

Every interface should have a deliberate visual identity.

Do not make every application look like the same AI-generated SaaS dashboard.

## 6.3 Visual Hierarchy

Establish a clear hierarchy.

Users should immediately understand:

- What page they are viewing.
- What information matters.
- What actions are available.
- What the primary action is.
- What information is secondary.

Use size, contrast, spacing, alignment, and typography to establish hierarchy.

## 6.4 Design Refinement Workflow

When using Unslop:

1. Inspect the actual rendered screen.
2. Audit visual inconsistencies.
3. Identify generic AI design patterns.
4. Establish a product-specific visual direction.
5. Refine spacing.
6. Refine colors.
7. Refine icons.
8. Refine copy.
9. Refine typography.
10. Refine layout.
11. Refine details and visuals.
12. Refine motion.
13. Compare the final rendered screen.

Preserve existing functionality and important content.

If a screen is already well-designed, prefer small improvements over unnecessary redesign.

---

# 7. Tailwind CSS 4

Use modern Tailwind CSS 4 conventions.

- Prefer utility classes for component styling.
- Use CSS variables for design tokens.
- Use @theme for theme configuration.
- Use @utility for reusable custom utilities when justified.
- Avoid outdated Tailwind configuration patterns.
- Avoid excessive arbitrary values.
- Keep class lists understandable.
- Use responsive variants intentionally.
- Use dark mode consistently.

Extract repeated styling into shared components or meaningful utilities.

Do not create separate CSS files for every component without a reason.

---

# 8. Radix UI and shadcn/ui

Prefer accessible, composable primitives.

Use Radix UI or existing shadcn/ui components for:

- Dialogs
- Dropdown menus
- Popovers
- Selects
- Tabs
- Tooltips
- Checkboxes
- Radio groups
- Accordions
- Command menus

Rules:

- Preserve keyboard interactions.
- Preserve focus management.
- Provide accessible labels.
- Handle open and close states.
- Use appropriate portals.
- Avoid unnecessary custom implementations of complex accessible primitives.

Do not blindly install duplicate UI components when the project already has them.

Customize primitives to match the product's design system.

---

# 9. Forms and Interactions

Use React Hook Form and Zod when appropriate.

Forms should support:

- Clear field labels.
- Validation messages.
- Loading states.
- Disabled states.
- Success feedback.
- Error feedback.
- Appropriate keyboard behavior.
- Duplicate submission prevention.

Do not place every form inside a large generic component.

Create reusable form fields when they have genuinely shared behavior.

Keep form-specific business rules within the feature.

## Interaction Standards

Every interactive element must have:

- A clear purpose.
- An appropriate visual state.
- Keyboard accessibility.
- Feedback after interaction.
- Correct disabled behavior.

Avoid decorative controls that do nothing.

---

# 10. Responsive Design

Design mobile, tablet, and desktop layouts deliberately.

Do not simply shrink desktop layouts to fit mobile screens.

Consider:

- Navigation behavior.
- Sidebar collapse.
- Table overflow.
- Card density.
- Modal sizing.
- Form stacking.
- Touch target sizes.
- Text wrapping.
- Responsive typography.

Use CSS breakpoints intentionally.

Avoid unnecessary breakpoint proliferation.

---

# 11. Accessibility

Follow WCAG accessibility principles.

- Use semantic HTML.
- Provide accessible names.
- Use correct heading hierarchy.
- Maintain sufficient color contrast.
- Support keyboard navigation.
- Preserve visible focus indicators.
- Avoid color-only status indicators.
- Respect reduced-motion preferences.
- Provide alternative text for meaningful images.
- Ensure interactive controls are usable with assistive technologies.

Never sacrifice accessibility for visual appearance.

---

# 12. Motion and Animation

Use Motion only when animation improves usability or communication.

Appropriate use cases:

- Dialog transitions.
- Navigation transitions.
- Expandable sections.
- List entrance animations.
- Subtle feedback.
- Drag and drop.
- Loading transitions.

Rules:

- Keep animations purposeful.
- Avoid excessive movement.
- Avoid animating every component.
- Avoid unnecessary background animations.
- Respect prefers-reduced-motion.
- Avoid animation that interferes with interaction.

Prefer subtle, fast, predictable transitions.

---

# 13. Performance

Optimize actual application performance.

Prioritize:

- Server Components.
- Small client boundaries.
- Code splitting.
- Dynamic imports where useful.
- next/image.
- next/font.
- Avoiding unnecessary hydration.
- Avoiding unnecessary rerenders.
- Stable component props.
- Appropriate memoization.
- Virtualization for genuinely large lists.

Do not use useMemo, useCallback, or memo everywhere.

Use them when profiling or architectural requirements justify them.

Avoid shipping large dependencies for trivial functionality.

---

# 14. State Management

Choose state management based on scope.

- Local component state for isolated interactions.
- URL state for shareable navigation, filtering, and pagination.
- Context for appropriate shared UI state.
- Existing state libraries when the project already uses them.

Avoid introducing global state management for simple local interactions.

Do not duplicate server data unnecessarily in client state.

Keep state ownership clear.

---

# 15. Next.js Development Tools

Use available Next.js development tools instead of guessing framework behavior.

## 15.1 Version Detection

Before implementing:

1. Inspect package.json.
2. Identify the installed Next.js version.
3. Read relevant documentation for that version.
4. Inspect existing application conventions.
5. Avoid APIs that do not exist in the installed version.

## 15.2 Next.js Documentation

Prefer the official documentation.

https://nextjs.org/docs

When available, use the documentation bundled with the installed Next.js package.

Do not blindly copy examples from newer versions into older projects.

## 15.3 Next.js DevTools MCP

If configured and compatible:

- Discover running Next.js servers.
- Inspect routes and project metadata.
- Check runtime errors.
- Inspect compilation issues.
- Inspect development logs.
- Investigate Server Actions where relevant.

Use the live development server to understand the application.

Do not claim runtime verification if the development server or required tools are unavailable.

## 15.4 Next Dev Loop

If installed and its prerequisites are satisfied:

Use the official next-dev-loop skill to:

1. Inspect the running application.
2. Identify the relevant rendered components.
3. Make focused changes.
4. Check compilation.
5. Check runtime errors.
6. Verify actual browser behavior.
7. Inspect component behavior when necessary.

Follow its own prerequisite checks. Do not bypass version or browser requirements.

---

# 16. Browser Verification

Never consider a frontend implementation complete merely because TypeScript passes.

Where possible, run the application and inspect it in a real browser.

Verify:

- Page rendering.
- Responsive behavior.
- Navigation.
- Forms.
- Dialogs.
- Dropdowns.
- Loading states.
- Empty states.
- Error states.
- Browser console.
- Runtime errors.
- Accessibility issues.

Take screenshots when useful.

Compare the rendered result against the intended design.

If the UI does not render correctly, investigate and fix the underlying issue.

---

# 17. Development Workflow

Before implementing:

1. Inspect the project structure.
2. Read package.json.
3. Identify installed versions.
4. Inspect existing design tokens.
5. Inspect reusable UI components.
6. Understand the page structure.
7. Identify existing patterns.
8. Plan component boundaries.

During implementation:

1. Reuse existing components.
2. Extract meaningful feature components.
3. Maintain clear responsibilities.
4. Keep components composable.
5. Maintain type safety.
6. Preserve responsive behavior.
7. Follow the existing design system.
8. Avoid unnecessary dependencies.

After implementation:

1. Run TypeScript checks.
2. Run linting.
3. Run relevant tests.
4. Start or reuse the development server.
5. Inspect runtime errors.
6. Verify browser rendering.
7. Review accessibility.
8. Refine visual inconsistencies.

---

# 18. Strict Rules

These rules are mandatory.

1. Never put an entire feature inside one enormous React component.
2. Never create meaningless components just to increase modularity.
3. Never duplicate shared UI unnecessarily.
4. Never introduce a new design system without examining the existing one.
5. Never use generic AI-generated UI patterns without design justification.
6. Never use Client Components unnecessarily.
7. Never ignore responsive behavior.
8. Never sacrifice accessibility.
9. Never add dependencies without a reason.
10. Never assume a Next.js API is supported without checking its version.
11. Never use arbitrary CSS values when an existing design token is appropriate.
12. Never overuse animations.
13. Never mark a page complete without checking its actual behavior when verification is available.
14. Never change existing functionality during a visual redesign unless requested.
15. Prefer focused, maintainable changes over unnecessary rewrites.

---

# 19. Official References

- Next.js: https://nextjs.org/docs
- React: https://react.dev
- Tailwind CSS: https://tailwindcss.com/docs
- Radix UI: https://www.radix-ui.com/primitives/docs/overview/introduction
- shadcn/ui: https://ui.shadcn.com/docs
- Motion: https://motion.dev/docs
- Lucide: https://lucide.dev/guide/packages/lucide-react
- React Hook Form: https://react-hook-form.com/
- Zod: https://zod.dev/
- Next.js DevTools MCP: https://github.com/vercel/next-devtools-mcp
- Next.js Agent Skills: https://github.com/vercel/next.js
- Unslop: https://github.com/heydamir/unslop

---

# Installed Skills (MANDATORY - Read Before Any Code)

The following skills are installed and MUST be read before implementing any frontend code:

## 1. Unslop Skill
**Location**: `.agents/skills/unslop/SKILL.md`
**Purpose**: Turns vibecoded, AI-looking UI into a designed interface with its own character. Fixes spacing, color, icons, copy, type, layout, details, visuals and motion in that order.
**When to use**: Always - for any UI work to avoid generic AI-generated patterns (purple gradients, glows, gradient text, emoji labels, glossy blobs, etc.)

## 2. Frontend Design Skill
**Location**: `.agents/skills/frontend-design/SKILL.md`
**Purpose**: Guidance for distinctive, intentional visual design when building new UI or reshaping existing ones. Helps with aesthetic direction, typography, and making choices that don't read as templated defaults.
**When to use**: Always - for any new UI design or visual refinement work

### How to Load Skills
Before starting any frontend task, run:
```bash
# In opencode, use the skill tool:
skill("unslop")
skill("frontend-design")
```

Or read the skill files directly:
- `.agents/skills/unslop/SKILL.md`
- `.agents/skills/frontend-design/SKILL.md`

---

# Final Objective

Build frontend applications that look intentionally designed and are architecturally maintainable.

Every implementation should demonstrate:

- Modular component architecture.
- Reusable and composable components.
- Consistent design systems.
- Modern Next.js conventions.
- Type-safe React development.
- Responsive layouts.
- Accessible interactions.
- Purposeful animation.
- High visual quality.
- Verified browser behavior.

The goal is to produce interfaces that look like they were built by an experienced frontend engineering and product design team, not automatically assembled from generic AI templates.

---

# Skill Enforcement Rules

1. **MANDATORY**: Before writing ANY frontend code, you MUST load and read both `unslop` and `frontend-design` skills
2. **MANDATORY**: Apply Unslop principles to avoid AI-generated design patterns (Section 6.1 of this document)
3. **MANDATORY**: Follow the visual refinement workflow from Unslop (Section 6.4)
4. **MANDATORY**: Use Frontend Design skill for aesthetic direction and typography choices
5. **VERIFICATION**: After implementation, verify actual browser rendering (Section 16)
6. **NO EXCEPTIONS**: These skills are not optional - they are required for all frontend work
