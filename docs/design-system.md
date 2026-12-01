# Sportmitr visual direction

Sportmitr is an India-first, multilingual sports discovery and information product. Its interface should feel like a current sports desk: editorial clarity, scoreline readability and quick access to a fan's chosen competitions. It must not look like a betting product, fantasy-money dashboard or a generic analytics SaaS.

## Visual system
- Ground: cool, light neutral surfaces for long reading sessions, with an optional deep navy theme.
- Primary: navy/blue for navigation and primary actions. Red is reserved for live states and occasional important actions.
- Typography: native system UI fonts for body text, with Impact/Arial Narrow fallbacks for display headings. Fonts are not fetched from third-party CDNs.
- Information hierarchy: participants and scores first, competition/source context second, supporting metadata last. Unknown data is labelled unavailable or unverified.
- Density: compact enough to scan fixtures and directories, but body copy and controls remain comfortably readable.
- Motion: brief route transitions and state feedback only; obey reduced-motion preferences. Motion never hides essential content or fabricates live activity.
- Icons: one Lucide stroke family. No emoji used as UI icons.
- Mobile: five-item bottom navigation, 44px minimum controls, safe-area padding and single-column match/news reading.

## Audience and usage scene
Fans in India use Sportmitr between work, study, travel and match time on mid-range phones. The surface should make it easy to check verified information in a few seconds, then open a match centre or detail page without getting lost.

## Deliberately excluded
No paywall, gambling language, fake live ticker, unverified scoreboards, decorative data visualisations without real data, oversized motion, gradient text, hidden-content reveal or copied third-party player photography.

## UI quality gates
- Body text defaults to 16px and longer copy stays around 65–75 characters per line.
- Text contrast targets WCAG AA (4.5:1 for normal text).
- Forms have visible labels, useful autocomplete, clear loading/error/success states and 44px actions.
- Empty, error and loading states explain the situation and provide the next useful action.
- Validate at 375px, 768px, 1024px and 1440px widths.
