export function ErrorBanner({ message }) {
  if (!message) {
    return null;
  }
  return <div className="error-box">Ошибка: {message}</div>;
}

export function SuccessBanner({ message }) {
  if (!message) {
    return null;
  }
  return <div className="success-box">{message}</div>;
}

export function LoadingBlock({ label = "Загрузка..." }) {
  return (
    <div className="loading-block">
      <span className="loading-dot" />
      <strong>{label}</strong>
    </div>
  );
}
