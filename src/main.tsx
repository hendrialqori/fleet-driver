import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { getValidAuth, setupAuth } from "@/features/auth"
import { setupUploadQueue } from "@/features/upload-queue"
import { cleanupSelectedPlates } from "@/features/vehicle"
import { hydrateOfflineCache } from "@/shared/lib/offlineCache"

setupAuth()
setupUploadQueue()
cleanupSelectedPlates()

function render() {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>
  )
}

// Muat cache offline driver ke memori dulu agar layar langsung tampil dengan
// data terakhir (juga tanpa sinyal), lalu render.
const driverId = getValidAuth()?.driver.id
if (driverId === undefined) render()
else void hydrateOfflineCache(driverId).finally(render)
