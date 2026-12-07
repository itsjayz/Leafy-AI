import { Feather, ListChecks, WandSparkles, type LucideIcon } from 'lucide-react';

export interface Suggestion {
  icon: LucideIcon;
  label: string;
  prompt: string;
}

/** Starting points, shared by the landing chips and the composer's + menu. */
export const SUGGESTIONS: Suggestion[] = [
  { icon: WandSparkles, label: 'Surprise me', prompt: 'Surprise me with something interesting' },
  { icon: ListChecks, label: 'Help me plan', prompt: 'Help me plan something, where do I start?' },
  { icon: Feather, label: 'Write a little poem', prompt: 'Write me a little poem about the forest' },
];
