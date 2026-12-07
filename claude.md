# Claude Code Project Instructions

## Project

Redesign ChatGPT as **The Living Intelligence**: a calm, immersive AI
conversation experience set in an enchanted forest. The AI is
represented by a small green forest sage mascot with a wand.

## Core layout requirement

-   Keep the supplied mascot in the central focal area shown in the
    visual reference (the circled "Hey" region).
-   Place the greeting and conversation UI **below the mascot**.
-   Keep the mascot visible above the chat; do not move it into the
    composer, sidebar, or message bubbles.
-   On the empty state, the composition should feel like a cinematic
    landing scene. During a conversation, preserve the mascot's position
    and let the chat area below it grow and scroll.

## Assets and fidelity

-   Use the provided `.riv` mascot asset as the source of truth.
-   Do not regenerate, redraw, or alter the mascot's identity,
    silhouette, proportions, facial features, colors, or wand.
-   First inspect the Rive file for artboards, state machines,
    animations, and input names. Report what is actually present before
    assuming capabilities.
-   If it contains usable animation/state-machine controls, integrate
    and trigger them. If it is static or lacks controls, do not claim
    the mascot is animated; use restrained CSS ambient effects around it
    and explain the limitation.
-   Do not fabricate Rive state machine or input names. Confirm names
    from the asset or use the Rive editor/runtime inspection workflow.

## Experience states

Implement clear states: 1. `idle` --- waiting, calm ambient presence. 2.
`thinking` --- request is processing; use available mascot/Rive behavior
and Thinking Orbs if configured. 3. `responding` --- response is
arriving; the mascot settles and the message stream updates. 4. `error`
--- clear, recoverable error feedback.

The state transitions must be driven by the chat flow, not by arbitrary
timers alone.

## Product behavior

-   Working composer: Enter sends; Shift+Enter inserts a newline.
-   Scrollable conversation history.
-   Responsive desktop/mobile layouts.
-   Provide a local mock-response mode if no API is configured.
-   Do not require a paid API or expose secrets in frontend code.
-   Keep code modular and accessible; use semantic HTML and keyboard
    focus states.
-   Avoid scope creep. Build the core experience before optional
    features.

## Design quality

-   Prioritize visual hierarchy, readable contrast, atmospheric
    restraint, and polished motion.
-   The forest is atmosphere; the mascot is personality; the UI is the
    interaction layer.
-   Avoid a generic chatbot reskin, busy dashboards, excess neon, and
    distracting animation.

## Workflow

1.  Inspect the existing project, dependencies, and asset files.
2.  Inspect the `.riv` file's actual contents/capabilities.
3.  Summarize the implementation plan briefly.
4.  Implement the experience using the stack specified in
    `tech-stack.md`.
5.  Verify the main states, responsiveness, and keyboard behavior.
6.  Do not replace existing project structure without a reason.
