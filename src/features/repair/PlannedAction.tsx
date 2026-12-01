interface Props {
  label: string
  available: boolean
  onClick?: () => void
}

/** Onarim eylemi: yetenek acik ve eylem baglanmis degilse tiklanamaz ve "Planned" yazar. */
export default function PlannedAction({ label, available, onClick }: Props) {
  const enabled = available && onClick !== undefined
  return (
    <button
      type="button"
      className="planned-action"
      disabled={!enabled}
      onClick={onClick}
      title={enabled ? undefined : `${label} is not available yet`}
    >
      {label}
      {!enabled && <small>Planned</small>}
    </button>
  )
}
