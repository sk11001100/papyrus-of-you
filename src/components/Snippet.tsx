import { CopyButton } from './CopyButton';

/** A block of text to paste somewhere else, with a button that copies it. */
export function Snippet({ title, text }: { title: string; text: string }) {
  return (
    <div className="snippet">
      <header>
        <span>{title}</span>
        <CopyButton text={text} />
      </header>
      <pre tabIndex={0}>
        <code>{text}</code>
      </pre>
    </div>
  );
}
