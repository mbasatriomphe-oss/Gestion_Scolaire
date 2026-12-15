import { Button } from '@/components/ui/button'

export function Pagination({ page, last, disabled, onChange }: {
  page: number
  last: number
  disabled?: boolean
  onChange: (page: number) => void
}) {
  if (last < 2) return null

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-2 text-sm">
      <Button variant="outline" size="sm" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>Précédent</Button>
      <span>{page} / {last}</span>
      <Button variant="outline" size="sm" disabled={disabled || page >= last} onClick={() => onChange(page + 1)}>Suivant</Button>
    </nav>
  )
}