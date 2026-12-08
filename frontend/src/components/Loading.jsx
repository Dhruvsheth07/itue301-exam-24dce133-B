function Loading({ message = 'Loading...', fullPage = false }) {
  return (
    <div
      className={`loading-container ${fullPage ? 'loading-fullpage' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="loading-spinner" aria-hidden="true" />
      <p className="loading-text">{message}</p>
    </div>
  );
}

export default Loading;
