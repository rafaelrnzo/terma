export const CHECKIN_METHOD_LABEL = {
  KAMERA: "Camera · identity confirmed",
  PRATINJAU_KAMERA: "Camera preview",
  TAP_KARTU: "Card tap at kiosk",
}
export type CheckinMethod = keyof typeof CHECKIN_METHOD_LABEL

export function isCheckinMethod(value: unknown): value is CheckinMethod {
  return value === "KAMERA" || value === "PRATINJAU_KAMERA" || value === "TAP_KARTU"
}

export function cameraErrorMessage(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") return "Camera permission not granted. Allow camera access in the browser, or use the preview and card tap."
    if (error.name === "NotFoundError" || error.name === "OverconstrainedError") return "Camera not found. Connect a camera, or use the preview and card tap."
    if (error.name === "NotReadableError") return "The camera is in use by another app. Close that app and try again."
  }
  return "The camera could not be opened. Try again, use the preview, or choose card tap."
}
