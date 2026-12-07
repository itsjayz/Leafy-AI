import type { ChatMessage } from '../types/chat';

export interface RespondOptions {
  signal: AbortSignal;
  /** 0 on the first try, then 1, 2… for each retry of the same prompt. */
  attempt: number;
}

/**
 * Anything that can answer a conversation as a stream of text chunks.
 * Swap `mockResponder` for one that calls your own server route; never put
 * an API key in this frontend.
 */
export type Responder = (history: ChatMessage[], options: RespondOptions) => AsyncIterable<string>;

export class ResponderError extends Error {}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const id = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(id);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

const between = (min: number, max: number) => min + Math.random() * (max - min);

const SURPRISES = [
  "Some forests really do glow. A few fungi, like *Mycena chlorophos*, are bioluminescent: they make their own soft green light. People once called this glow **foxfire**.",
  "Trees in a forest are often linked underground by fungal threads called **mycorrhizal networks**. The fungi trade water and minerals for sugars from the trees' roots.",
  "Moss has no true roots. It drinks through its leaves, which is why a dry clump can spring back to green within hours of rain.",
];

function composeReply(prompt: string): string {
  const p = prompt.toLowerCase();
  const topic = prompt.trim().replace(/\s+/g, ' ').slice(0, 80);

  if (/^(hi|hello|hey|yo|good (morning|evening|afternoon))\b/.test(p)) {
    return "Hello! I'm Leafy, the forest sage. I keep this little clearing tidy and I love a good question.\n\nAsk me to untangle a plan, write you something small, or surprise you with a forest fact.";
  }
  if (/surprise|fact|something interesting/.test(p)) {
    return `Here's one I like.\n\n${SURPRISES[Math.floor(Math.random() * SURPRISES.length)]}\n\nWant another?`;
  }
  if (/poem|haiku|verse|write me/.test(p)) {
    return 'A small one, from the clearing:\n\n*Moss keeps the quiet,*\n*a wand-light hums in the fern,*\n*your question takes root.*';
  }
  if (/plan|organi[sz]e|schedule|steps|where do i start/.test(p)) {
    return "Here's a gentle way to shape any plan:\n\n1. **Name the outcome.** One sentence for what \"done\" looks like.\n2. **List what's fixed.** Deadlines, budget, people, things you can't move.\n3. **Find the first small step.** Something you could finish in under an hour.\n4. **Leave room to breathe.** Plans that are packed to the edge tend to snap.\n\nTell me what you're planning and I'll help you fill these in.";
  }
  return `That's a lovely thing to wonder about: *"${topic}"*.\n\nI'm running in **prototype mode**, so these are sample replies rather than real answers. When a model is connected, this is where I'd answer properly, streaming in just like this.\n\nUntil then, try asking me for a plan, a poem, or a surprise.`;
}

/** Local stand-in for a model: thinks briefly, then streams a canned reply. */
export const mockResponder: Responder = async function* (history, { signal, attempt }) {
  const prompt = [...history].reverse().find((m) => m.role === 'user')?.content ?? '';

  await sleep(between(1800, 2800), signal);

  // Typing "/error" lets you see the error state. Retrying succeeds.
  if (prompt.trim().startsWith('/error') && attempt === 0) {
    throw new ResponderError('The magic fizzled before Leafy could answer.');
  }

  const words = composeReply(prompt.replace(/^\/error\s*/, '') || 'hello').match(/\S+\s*/g) ?? [];
  for (const word of words) {
    await sleep(between(22, 55), signal);
    yield word;
  }
};
