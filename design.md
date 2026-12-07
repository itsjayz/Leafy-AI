# Product & Interaction Design --- The Living Intelligence

## Design premise

The AI feels present as a forest sage mascot, while the actual
conversation remains the primary task. The mascot occupies the central
hero area; the greeting and chat are positioned below it.

## Layout

### Empty state

1.  Full-viewport forest environment.
2.  Mascot centered in the focal light, at the position indicated in the
    supplied reference.
3.  Greeting immediately below or visually paired with the mascot.
4.  A few optional prompt suggestions, only if they do not clutter the
    composition.
5.  Glassmorphic composer anchored near the bottom.

### Active conversation

-   Keep the mascot in the same central/top focal zone; do not relocate
    it into the chat.
-   Conversation content sits below the mascot and above the composer.
-   The conversation region is independently scrollable.
-   As messages accumulate, reduce the hero's vertical footprint
    responsively if needed, but preserve mascot visibility and placement
    relative to the chat.
-   The composer remains anchored to the bottom safe area.

### Responsive behavior

-   Desktop: centered, constrained content width; generous atmospheric
    margins.
-   Mobile: compact hero, smaller mascot display, chat region gets
    priority; composer respects safe-area insets.
-   Avoid horizontal overflow.

## Interaction states

### Idle

-   Mascot rests.
-   Any idle animation should be subtle (e.g. breathing/blink) and only
    if the Rive asset supports it.
-   Greeting: "Hey, what are we exploring today?"
-   Composer placeholder: "Ask me anything..."

### Thinking

-   Trigger when a submitted message is being processed.
-   Display a clear but calm status such as "Gathering a little
    magic..."
-   Trigger a verified Rive animation/state machine input if available.
-   Thinking Orbs may be integrated as an additional state visualization
    if the chosen component is available and compatible; avoid competing
    focal effects.
-   Do not show generic three-dot loading as the primary AI presence.

### Responding

-   Stream or progressively reveal the mock/API response when supported.
-   Mascot should return toward a calm state; do not animate it
    continuously while the user reads.
-   Keep response typography and spacing highly readable.

### Error

-   Present concise, recoverable error copy near the composer or
    response.
-   Allow retry without losing the user's prompt.

## Chat behavior

-   Enter sends.
-   Shift+Enter adds a newline.
-   Disable or guard duplicate submission while a request is in flight.
-   Maintain message order and scroll to the latest message when
    appropriate.
-   Avoid forcibly scrolling if the user has scrolled upward to read
    older messages.
-   Mock mode must visibly be a prototype behavior only if relevant.

## Suggested copy

-   Greeting: "Hey, what are we exploring today?"
-   Composer placeholder: "Ask me anything..."
-   Thinking status: "Gathering a little magic..."
-   Empty helper: "A question, an idea, or a little curiosity."

## Accessibility

-   Keyboard-operable controls and visible focus.
-   Accessible names for icon-only buttons.
-   Status changes announced appropriately (e.g. live region for
    thinking/responding).
-   Maintain sufficient contrast over the background.
-   Honor `prefers-reduced-motion`.
-   Do not communicate state through color or animation alone.

## Scope boundary

MVP: hero/mascot placement, chat composer, conversation history,
idle/thinking/responding/error states, responsive layout, mock
responses. Defer: accounts, persistent cloud history, voice, complex 3D
environment, advanced personalization.
