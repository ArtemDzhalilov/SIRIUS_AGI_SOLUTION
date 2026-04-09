function clampPercent(value, max) {
  if (!max) {
    return 0;
  }
  return Math.max(0, Math.min(100, (Number(value ?? 0) / max) * 100));
}

export function ScoreBar({ label, value, max = 1, formatValue, tone = "accent" }) {
  const percent = clampPercent(value, max);

  return (
    <div className="score-bar">
      <div className="score-bar-head">
        <span>{label}</span>
        <strong>{formatValue ? formatValue(value) : value}</strong>
      </div>
      <div className="score-bar-track">
        <span className={`score-bar-fill tone-${tone}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
