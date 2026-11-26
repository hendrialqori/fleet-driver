import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { setupAuth } from "@/features/auth"
import { setupUploadQueue } from "@/features/upload-queue"
import { cleanupSelectedPlates } from "@/features/vehicle"

setupAuth()
setupUploadQueue()
cleanupSelectedPlates()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
