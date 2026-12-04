/**
 * Label jabatan driver (`driver.position`). Hanya untuk tampilan; hak akses
 * tetap dari `driver.permissions`. Nilai lain/kosong → "Driver".
 */
export function positionLabel(position: string | null | undefined): string {
  return position === "supervisor-driver" ? "Supervisor Driver" : "Driver"
}

export function isSupervisorPosition(
  position: string | null | undefined
): boolean {
  return position === "supervisor-driver"
}
