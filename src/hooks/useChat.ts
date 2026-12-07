import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { ChatError, ChatMessage, ChatStatus } from '../types/chat';
import { type Responder, ResponderError } from '../lib/responder';

interface State {
  messages: ChatMessage[];
  status: ChatStatus;
  error: ChatError | null;
  /** Increments each time a reply finishes normally; the mascot reacts to it. */
  completed: number;
}

type Action =
  | { type: 'send'; message: ChatMessage | null }
  | { type: 'start'; id: string }
  | { type: 'append'; id: string; chunk: string }
  | { type: 'finish'; id: string | null; stopped: boolean }
  | { type: 'fail'; id: string | null; error: ChatError }
  | { type: 'reset' };

const initial: State = { messages: [], status: 'idle', error: null, completed: 0 };

function patch(messages: ChatMessage[], id: string, fn: (m: ChatMessage) => ChatMessage) {
  return messages.map((m) => (m.id === id ? fn(m) : m));
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'send':
      return {
        ...state,
        messages: action.message ? [...state.messages, action.message] : state.messages,
        status: 'thinking',
        error: null,
      };
    case 'start':
      return {
        ...state,
        status: 'responding',
        messages: [...state.messages, { id: action.id, role: 'assistant', content: '', status: 'streaming' }],
      };
    case 'append':
      return {
        ...state,
        messages: patch(state.messages, action.id, (m) => ({ ...m, content: m.content + action.chunk })),
      };
    case 'finish':
      return {
        ...state,
        status: 'idle',
        completed: action.stopped ? state.completed : state.completed + 1,
        messages: action.id
          ? patch(state.messages, action.id, (m) => ({ ...m, status: action.stopped ? 'stopped' : 'done' }))
          : state.messages,
      };
    case 'fail':
      return {
        ...state,
        status: 'error',
        error: action.error,
        messages: action.id
          ? patch(state.messages, action.id, (m) => ({ ...m, status: 'stopped' }))
          : state.messages,
      };
    case 'reset':
      return { ...initial, completed: state.completed };
  }
}

const uid = () => Math.random().toString(36).slice(2, 10);

export function useChat(responder: Responder) {
  const [state, dispatch] = useReducer(reducer, initial);
  const messagesRef = useRef(state.messages);
  const abortRef = useRef<AbortController | null>(null);
  const attemptRef = useRef(0);
  /** Bumped on reset so a request from a cleared chat can't touch the new one. */
  const generationRef = useRef(0);

  useEffect(() => {
    messagesRef.current = state.messages;
  }, [state.messages]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(
    async (text: string, isRetry: boolean) => {
      if (abortRef.current) return; // a request is already in flight
      const controller = new AbortController();
      abortRef.current = controller;
      const generation = generationRef.current;
      const dispatchIfCurrent = (action: Action) => {
        if (generationRef.current === generation) dispatch(action);
      };

      const userMessage: ChatMessage | null = isRetry
        ? null
        : { id: uid(), role: 'user', content: text, status: 'done' };
      attemptRef.current = isRetry ? attemptRef.current + 1 : 0;
      const history = userMessage ? [...messagesRef.current, userMessage] : messagesRef.current;
      dispatch({ type: 'send', message: userMessage });

      let replyId: string | null = null;
      try {
        for await (const chunk of responder(history, { signal: controller.signal, attempt: attemptRef.current })) {
          if (!replyId) {
            replyId = uid();
            dispatchIfCurrent({ type: 'start', id: replyId });
          }
          dispatchIfCurrent({ type: 'append', id: replyId, chunk });
        }
        dispatchIfCurrent({ type: 'finish', id: replyId, stopped: false });
      } catch (err) {
        if (controller.signal.aborted) {
          dispatchIfCurrent({ type: 'finish', id: replyId, stopped: true });
        } else {
          const message =
            err instanceof ResponderError ? err.message : 'Something went wrong while Leafy was answering.';
          dispatchIfCurrent({ type: 'fail', id: replyId, error: { message, retryText: text } });
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [responder],
  );

  const send = useCallback((text: string) => {
    const trimmed = text.trim();
    if (trimmed) void run(trimmed, false);
  }, [run]);

  const retry = useCallback(() => {
    if (state.error) void run(state.error.retryText, true);
  }, [run, state.error]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    generationRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;
    dispatch({ type: 'reset' });
  }, []);

  return { ...state, busy: state.status === 'thinking' || state.status === 'responding', send, retry, stop, reset };
}
