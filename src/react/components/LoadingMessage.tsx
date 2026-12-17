interface LoadingMessageProps {
  text: string;
  // small, for a dashboard panel
  compact?: boolean;
}

// While a request is on its way: spinner and muted text, no box.
export function LoadingMessage({ text, compact = false }: LoadingMessageProps) {
  return (
    <div className={"state-message state-loading" + (compact ? " compact" : "")} role="status">
      <div className="spinner"></div>
      <p>{text}</p>
    </div>
  );
}
