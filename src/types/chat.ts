export type Role = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  /** streaming: tokens still arriving; stopped: the user halted it early. */
  status: 'streaming' | 'done' | 'stopped';
}

/** The four experience states. Every transition is driven by the chat flow. */
export type ChatStatus = 'idle' | 'thinking' | 'responding' | 'error';

export interface ChatError {
  message: string;
  /** The prompt to resend on retry, so nothing the user wrote is lost. */
  retryText: string;
}
