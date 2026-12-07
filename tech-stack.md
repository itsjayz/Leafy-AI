# Tech Stack --- The Living Intelligence

## Recommended MVP stack

  --------------------------------------------------------------------------
  Concern                 Choice                     Reason
  ----------------------- -------------------------- -----------------------
  Framework               React                      Component-based UI

  Language                TypeScript                 Safer state and
                                                     component contracts

  Build tool              Vite                       Lean, fast frontend
                                                     setup

  Styling                 Tailwind CSS               Efficient styling and
                                                     responsive utilities

  UI primitives           shadcn/ui (selectively)    Accessible controls
                                                     without imposing a full
                                                     visual system

  UI animation            Motion for React           Transitions and
                                                     restrained interface
                                                     motion

  Mascot runtime          `@rive-app/react-canvas`   Render the provided
                                                     `.riv` asset, if
                                                     compatible

  Icons                   Lucide React               Consistent minimal
                                                     iconography

  State                   React `useState` /         MVP chat and state
                          `useReducer`               transitions

  Initial response source Local mock responses       Prototype without API
                                                     spend

  Hosting                 Vercel                     Simple deployment
  --------------------------------------------------------------------------

## Keep it lean

-   Do not add Next.js unless routing, server rendering, or server-side
    features become necessary.
-   Do not add Redux for this MVP.
-   Do not add Three.js; the supplied forest image and 2D mascot are
    sufficient.
-   Do not add Supabase until authentication or persistent cross-device
    history is required.
-   Do not call a paid AI API during the initial mock prototype.
-   Never place API keys in client-side code.

## Rive integration caveat

The `.riv` file is an asset, not a guarantee of ready-to-trigger
animation. Inspect its artboards, animations, state machines, and inputs
first. Use only verified names. If the file lacks rigging or animation,
report that limitation instead of pretending the runtime can animate the
character automatically.

## Suggested project organization

``` text
src/
  components/
    forest/
      ForestScene.tsx
    mascot/
      SageMascot.tsx
    chat/
      ChatComposer.tsx
      Conversation.tsx
      Message.tsx
    ui/
  hooks/
    useChat.ts
  types/
    chat.ts
  styles/
    globals.css
  App.tsx
```

Adjust this organization to the current codebase; do not restructure
unnecessarily.
