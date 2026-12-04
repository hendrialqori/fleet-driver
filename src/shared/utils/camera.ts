/** Browser mendukung kamera di halaman (HTTPS / localhost + getUserMedia). */
export function supportsInAppCamera(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    window.isSecureContext
  )
}
