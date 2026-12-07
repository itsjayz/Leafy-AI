# Art Direction --- The Living Intelligence

## Concept

A tiny forest sage is the living presence of the AI: a gentle, magical
companion who inhabits a quiet, enchanted ecosystem. Its wand suggests
that thinking and responding are small acts of magic. The experience
should feel atmospheric and premium---not childish fantasy.

## Visual references and mood

-   Dark, cinematic forest with dense vegetation and depth.
-   Bioluminescent flowers, moss, delicate particles, and subtle
    teal-green light.
-   A central pool of soft illumination around the mascot.
-   Dark edges and negative space that protect the UI's legibility.
-   Glassmorphism used as a restrained interface material.

## Palette

Use these as starting tokens; tune against the supplied forest
background.

  Token            Suggested value            Use
  ---------------- -------------------------- ----------------------------------
  `forest-950`     `#06110E`                  deepest background
  `forest-900`     `#0A1B15`                  dark green surfaces
  `forest-800`     `#102820`                  elevated tinted surfaces
  `sage-400`       `#9DBD91`                  gentle accent
  `magic-300`      `#B9E8A5`                  wand/energy highlight, sparingly
  `ivory-100`      `#F1F3EC`                  primary text
  `ivory-300`      `#C4CCC3`                  secondary text
  `glass-border`   `rgba(230,255,238,0.14)`   subtle glass edge
  `glass-fill`     `rgba(9,24,18,0.48)`       translucent surfaces

## Environment

-   Use the supplied forest image as the primary backdrop where
    available.
-   Preserve its focal lighting and dark framing.
-   Layer only subtle atmosphere: slow particle drift, slight light
    bloom, and restrained depth/parallax if inexpensive and performant.
-   Do not let background animation compete with reading.
-   Ensure foreground UI remains readable across the brightest parts of
    the image. Add a subtle gradient/overlay if needed.

## Mascot --- Forest Sage

-   Use the supplied green character and Rive file unchanged.
-   Keep the character in the central focal area of the hero
    composition, matching the marked reference.
-   The wand is an intentional narrative cue: magic can represent AI
    activity.
-   Avoid emoji substitutes, image regeneration, or a different
    character asset.

## Glassmorphism

Use frosted glass for the composer and selectively for conversation
surfaces: - translucent deep-green fill - backdrop blur, where
supported - thin low-contrast border - soft, restrained shadow -
generous padding and rounded corners

Avoid stacking multiple glass panels or overusing glow effects.

## Typography

-   Modern, clean sans-serif.
-   Greeting can be expressive and slightly larger; body responses must
    prioritize readability.
-   Use restrained hierarchy and comfortable line-height.
-   Keep text contrast accessible; do not rely on glow for legibility.

## Motion principles

-   Organic, gentle, low-amplitude movement.
-   Motion should explain a state change or add ambient life.
-   Avoid constant bouncing, rapid particles, excessive scale changes,
    and long blocking animations.
-   Respect reduced-motion preferences.
