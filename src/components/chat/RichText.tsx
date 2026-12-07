import { Fragment, type ReactNode } from 'react';

/** Inline **bold** and *italic*. Safe while streaming: an unclosed marker stays literal. */
function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
      return <strong key={i} className="font-semibold text-ivory-100">{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2)
      return <em key={i} className="font-serif italic">{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** Paragraphs, "- " bullets, "1. " numbered lists and lines kept together. */
export function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split('\n');
        if (lines.every((l) => /^\d+\.\s/.test(l)))
          return (
            <ol key={i} className="list-decimal space-y-2 pl-6 marker:text-sage-400">
              {lines.map((l, j) => <li key={j} className="pl-1">{inline(l.replace(/^\d+\.\s/, ''))}</li>)}
            </ol>
          );
        if (lines.every((l) => /^[-•]\s/.test(l)))
          return (
            <ul key={i} className="list-disc space-y-2 pl-6 marker:text-sage-400">
              {lines.map((l, j) => <li key={j} className="pl-1">{inline(l.replace(/^[-•]\s/, ''))}</li>)}
            </ul>
          );
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}
