export function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0))
  return <div className="bar"><i style={{ width: `${pct}%`, background: color, boxShadow: `0 0 8px ${color}` }} /></div>
}

export function MacroCard({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="macro">
      <b>{label}</b>
      <div className="v" style={{ color }}>{Math.round(value)}<small>/{max}g</small></div>
      <Bar value={value} max={max} color={color} />
    </div>
  )
}
