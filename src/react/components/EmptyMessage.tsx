interface EmptyMessageProps {
  text: string;
  // small, for a dashboard panel
  compact?: boolean;
}

// Loaded successfully, but there is nothing: dashed outline, nothing went wrong.
export function EmptyMessage({ text, compact = false }: EmptyMessageProps) {
  return (
    <div className={"state-message state-empty" + (compact ? " compact" : "")}>
      <p>{text}</p>
    </div>
  );
}
