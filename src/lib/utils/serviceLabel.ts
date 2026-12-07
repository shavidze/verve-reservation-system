/**
 * Combine a service's category name with its variant description so admins
 * can tell apart same-name entries (e.g. "მანიკური — ერთ ფერში" vs
 * "მანიკური — გამაგრება გელით"). Falls back to the name alone when the
 * description is empty/null.
 */
export function serviceLabel(svc: { name: string; description?: string | null }): string {
  return svc.description ? `${svc.name} — ${svc.description}` : svc.name;
}
