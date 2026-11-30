import { highlight } from '@/features/inspect/highlight'

/** Tek satirin renklendirilmis hali. */
export default function CodeLine({ text, file }: { text: string; file: string }) {
  return (
    <code>
      {highlight(text, file).map((token, index) => (
        <span key={index} className={`code-${token.kind}`}>
          {token.text}
        </span>
      ))}
    </code>
  )
}
