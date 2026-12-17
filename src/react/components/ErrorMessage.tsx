interface ErrorMessageProps {
  text: string;
  // shows a "Try again" button
  onRetry?: () => void;
  // small, for a dashboard panel
  compact?: boolean;
}

// A request failed: red box, and a way to try again.
export function ErrorMessage({ text, onRetry, compact = false }: ErrorMessageProps) {
  return (
    <div className={"state-message state-error" + (compact ? " compact" : "")} role="alert">
      <p>{text}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
