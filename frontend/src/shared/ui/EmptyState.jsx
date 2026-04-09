export function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state-card">
      <strong>{title}</strong>
      <p>{description}</p>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
