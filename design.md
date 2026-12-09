# SamadhanSetu — Design System

## 1. Overview

SamadhanSetu is a digital platform that connects citizens, universities, industries, and administrators to solve real-world societal challenges through collaboration.

The interface should feel professional, trustworthy, modern, and accessible. It should make submitting challenges, reviewing requests, discovering opportunities, and managing collaborations simple.

The visual direction follows an editorial precision aesthetic:
- Bold and clear typography.
- Generous spacing and structured layouts.
- Clean cards with subtle borders.
- Minimal shadows and restrained colors.
- Consistent components across all user roles.
- Responsive layouts for desktop, tablet, and mobile.

The design should prioritize usability and clarity rather than decorative elements.

## 2. Color Palette

| Color | Hex Code | Usage |
|---|---|---|
| Primary | `#6366F1` | Primary buttons, links, active states, focus rings |
| Primary Hover | `#4F46E5` | Hover states for primary elements |
| Secondary | `#20970B` | Reserved for the SamadhanSetu brand highlight |
| Neutral | `#9C9C9C` | Muted text, placeholders, timestamps |
| Background | `#FAFAFA` | Main page background |
| Surface | `#FFFFFF` | Cards, panels, forms, navigation |
| Text Primary | `#0A0A0A` | Headings and primary labels |
| Text Secondary | `#6B6B6B` | Descriptions and secondary information |
| Border | `#E8E8EC` | Card borders, dividers, input borders |
| Success | `#10B981` | Approved, completed, successful actions |
| Warning | `#F59E0B` | Pending and needs-information states |
| Error | `#EF4444` | Rejected states, errors, destructive actions |

### Color usage rules
- Use indigo for interactive elements, not decorative text.
- Use green for the brand highlight and positive status indicators.
- Use warning colors for pending or attention-required states.
- Use red for rejected states and validation errors.
- Maintain readable contrast between text and backgrounds.
- Avoid decorative gradients.

## 3. Typography

### Fonts

- **Display and Headings:** General Sans (Fontshare)
- **Body and UI:** DM Sans (Google Fonts)
- **Code and Technical Text:** JetBrains Mono (Google Fonts)

### Typography scale

| Element | Size |
|---|---:|
| Display | 72px |
| Main Heading | 60px |
| Section Heading | 32px |
| Subheading | 24px |
| Body | 15px |
| Small Text | 13px |
| Caption | 12px |
| Overline | 11px |

### Typography rules
- Use General Sans with bold weight for headings.
- Use DM Sans for paragraphs, labels, buttons, and navigation.
- Use JetBrains Mono for technical information and code.
- Headings should have tight letter spacing (-0.03em to -0.04em).
- Maintain consistent font weights and readable line heights.
- Use responsive font sizes on smaller screens.

## 4. Layout and Spacing

### Main container
- Maximum width: 1280px.
- Horizontal padding: 24px.
- Center the main content.
- Use responsive layouts for mobile and tablet.

### Spacing scale

Use a 4px spacing system:

`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96px`

### Section spacing
- Mobile: 32px.
- Tablet: 48px.
- Desktop: 64px.

### Layout rules
- Use consistent spacing between sections.
- Avoid overcrowded dashboards.
- Use CSS Grid and Flexbox for responsive layouts.
- Keep forms easy to scan and complete.
- Maintain consistent alignment across dashboards.

## 5. Border Radius and Elevation

### Border radius

| Component | Radius |
|---|---:|
| Tags and small badges | 4px |
| Buttons and inputs | 6px |
| Panels and dropdowns | 8px |
| Cards and featured sections | 12px |
| Avatars and status dots | 9999px |

### Elevation
- Static cards use a subtle 1px border.
- Avoid shadows on static elements.
- On hover, cards move upward by 2px.
- Hover shadow: `0 8px 30px rgba(0,0,0,0.08)`.
- Primary button hover glow: `0 4px 12px rgba(99,102,241,0.35)`.
- Focus states use a 3px indigo ring.
- Use smooth transitions of approximately 200ms.

## 6. Navigation

Use a sticky navigation bar.

### Desktop navigation
- Height: 56px.
- Logo on the left.
- Navigation links in the center.
- User profile and role-specific actions on the right.
- White translucent background with backdrop blur.
- Subtle bottom border.

### Navigation by role

**Citizen**
- Home
- Submit Challenge
- My Challenges
- Profile

**Admin**
- Dashboard
- Challenges
- Universities
- Assignments
- Industry
- Projects

**University**
- Dashboard
- Available Challenges
- Assigned Challenges
- Proposals
- Projects

**Industry**
- Dashboard
- Collaboration Opportunities
- Projects
- Milestones

Only display navigation items that the logged-in role is authorized to access.

### Mobile navigation
- Use a hamburger menu.
- Display navigation inside a responsive drawer.
- Keep the logo and profile accessible.
- Ensure all navigation items are touch-friendly.

## 7. Buttons

### Primary button
- Indigo background: `#6366F1`.
- White text.
- 6px border radius.
- Medium font weight.

### Secondary button
- Transparent or white background.
- 1px border.
- Primary text color.

### Ghost button
- No border or background.
- Text changes on hover.

### Destructive button
- Red text and red border.
- Used for delete or reject actions.

### Button sizes

| Size | Height |
|---|---:|
| Small | 32px |
| Medium | 38px |
| Large | 44px |

### Button rules
- Buttons move upward by 1px on hover.
- Use clear action labels.
- Provide disabled and loading states.
- Avoid placing multiple primary buttons in the same section.

## 8. Cards

Cards are the main content surfaces throughout SamadhanSetu.

### General card style
- White background.
- 1px border: `#E8E8EC`.
- 12px border radius.
- Overflow hidden.
- Consistent internal padding.
- Subtle hover elevation.

### Challenge cards

Each challenge card should display:
- Challenge title.
- Short description.
- Category.
- State and district.
- Submission date.
- Current status.
- View Details action.

### University cards
Display:
- University name.
- Location.
- Relevant expertise or departments, when available.
- Matching challenge information.
- Assignment status.

### Project cards
Display:
- Project title.
- Related challenge.
- Assigned university.
- Industry partner, if assigned.
- Current project status.
- Milestone progress, when available.

Do not display information that is unavailable from the backend.

## 9. Forms and Inputs

Forms should be clean, readable, and easy to complete.

### Input styling
- White background.
- 1px border: `#E8E8EC`.
- 6px border radius.
- 10px vertical padding.
- 14px horizontal padding.
- 14px font size.

### Focus state
- Border changes to indigo.
- Add a 3px indigo focus ring.

### Error state
- Red border.
- Clear error message below the field.

### Challenge submission form

Include the following fields:
1. Challenge Title
2. Description
3. Category
4. State
5. District
6. Village or City
7. Image or document attachments

### Form behavior
- Clearly mark required fields.
- Validate user input.
- Display helpful validation messages.
- Show upload progress or upload errors.
- Disable submission while processing.
- Show a confirmation message after successful submission.

## 10. Status Chips

Use rounded pill-shaped status indicators.

| Status | Color | Meaning |
|---|---|---|
| Submitted | Neutral | Challenge submitted |
| Pending | Warning | Awaiting review |
| Needs Information | Warning | Citizen must provide more information |
| Approved | Success | Challenge approved |
| Rejected | Error | Challenge rejected |
| Assigned | Primary | Assigned to a university |
| Accepted | Success | Assignment accepted |
| In Progress | Primary | Work is ongoing |
| Completed | Success | Work completed |

Status chips must use consistent colors and readable text.

Always use the actual status returned by the backend.

## 11. Lists and Tables

Use structured lists and tables for dashboards and administrative workflows.

### List style
- Stacked rows.
- 1px dividers.
- 12px vertical padding.
- 16px horizontal padding.
- Subtle background change on hover.
- Clear alignment between labels and actions.

### Table style
- Clear column headings.
- Consistent row spacing.
- Responsive horizontal scrolling on smaller screens.
- Status chips inside status columns.
- Actions should be easy to identify.

## 12. Dashboards

Each role should have a dashboard that displays only relevant information.

### Citizen dashboard
- Welcome message.
- Submit Challenge action.
- Total submitted challenges.
- Pending challenges.
- Approved or rejected challenges.
- Recent challenge activity.

### Admin dashboard
- Total challenges.
- Pending reviews.
- Approved challenges.
- Rejected challenges.
- University assignments.
- Industry collaboration overview.
- Recent platform activity.

### University dashboard
- Assigned challenges.
- Available opportunities.
- Accepted assignments.
- Submitted proposals.
- Active projects.

### Industry dashboard
- Available collaboration opportunities.
- Active collaborations.
- Ongoing projects.
- Milestone updates.

Dashboard statistics must come from actual backend data. Do not use fake numbers in the integrated application.

## 13. Feedback and Notifications

Provide clear feedback for user actions.

### Success
Use green indicators for:
- Successful registration.
- Challenge submission.
- Challenge approval.
- Successful assignment.
- Proposal submission.

### Warning
Use warning indicators for:
- Pending reviews.
- Missing information.
- Actions requiring attention.

### Error
Use red indicators for:
- Invalid form input.
- Failed requests.
- Unauthorized actions.
- Rejected challenges.

Notifications should be concise and understandable.

## 14. Responsive Design

The application must work on:
- Desktop.
- Laptop.
- Tablet.
- Mobile.

### Responsive rules
- Desktop: full navigation and multi-column card layouts.
- Tablet: reduced columns and compact navigation.
- Mobile: single-column cards and drawer navigation.
- Forms should use full available width on mobile.
- Tables should support horizontal scrolling.
- Buttons should have touch-friendly sizes.
- Avoid horizontal page overflow.

## 15. Accessibility

- Use semantic HTML elements.
- Provide labels for every form field.
- Add meaningful alternative text to images.
- Ensure keyboard navigation works.
- Provide visible focus indicators.
- Maintain sufficient color contrast.
- Do not rely on color alone to communicate status.
- Use accessible button and link labels.

## 16. Dark Mode

The initial implementation should prioritize the defined light theme.

If dark mode is implemented, maintain the same visual identity:
- Use dark backgrounds and readable light text.
- Preserve indigo for interactive elements.
- Maintain clear card and input boundaries.
- Check contrast for every status color.
- Do not simply invert all colors.

## 17. Do's and Don'ts

### Do
- Use the defined color palette consistently.
- Use General Sans for headings and DM Sans for body text.
- Maintain the 4px spacing grid.
- Use 12px radius for cards.
- Use 6px radius for buttons and inputs.
- Make role-specific dashboards clear.
- Keep challenge information easy to scan.
- Provide loading, empty, success, and error states.
- Keep the interface responsive and accessible.

### Don't
- Do not use decorative gradients.
- Do not add unnecessary illustrations.
- Do not use indigo for decorative text.
- Do not add shadows to static cards.
- Do not show navigation actions that the current role cannot access.
- Do not display fake backend data.
- Do not create unnecessary UI components.
- Do not change the existing API contracts just to fit the frontend.
- Do not expose passwords, tokens, or sensitive configuration values.

## 18. Implementation Guidelines

- Follow the existing SamadhanSetu frontend project structure.
- Reuse existing components wherever possible.
- Keep components modular and reusable.
- Separate API calls from UI components.
- Connect forms and dashboards to the existing backend APIs.
- Handle loading, error, and empty states.
- Respect authentication and role-based authorization.
- Do not hardcode secrets or credentials.
- Preserve existing backend functionality.

**Final design direction:** SamadhanSetu should look like a modern, trustworthy civic-tech collaboration platform, using Genesis's clean editorial visual language while keeping every screen focused on solving societal challenges.