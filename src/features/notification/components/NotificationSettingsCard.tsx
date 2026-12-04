import { BellRingIcon, Loader2Icon, SendIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Switch } from "@/components/ui/switch"
import { isApiError } from "@/shared/lib/api"

import { usePushSubscription } from "../hooks/usePushSubscription"
import { sendTestPush } from "../services/notificationApi"
import type { PushStatus } from "../services/pushSubscription"

const STATUS_LABEL: Record<PushStatus, string> = {
  on: "Aktif",
  off: "Mati",
  denied: "Diblokir di browser",
  unsupported: "Tidak didukung",
}

function errorMessage(error: unknown, fallback: string): string {
  if (isApiError(error)) {
    return error.kind === "unauthorized" ? fallback : error.message
  }
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Izin notifikasi ditolak."
  }
  return error instanceof Error && error.message ? error.message : fallback
}

/**
 * Kartu "Notifikasi" di Akun: toggle push di HP ini + kirim notifikasi uji.
 * Tidak tampil bila push belum diatur di server (`public_key` null).
 */
export function NotificationSettingsCard() {
  const push = usePushSubscription()
  const [testing, setTesting] = useState(false)

  if (!push.publicKey || push.status === null) return null

  const on = push.status === "on"
  const toggleable = push.status === "on" || push.status === "off"

  function handleToggle(checked: boolean) {
    // Tanpa await sebelum enable(): izin notifikasi butuh gestur pengguna.
    const action = checked ? push.enable() : push.disable()
    void action.then(
      () => {
        if (!checked) toast.success("Notifikasi di HP ini dimatikan")
      },
      (error: unknown) => {
        toast.error(
          errorMessage(
            error,
            checked
              ? "Notifikasi gagal diaktifkan. Coba lagi."
              : "Notifikasi gagal dimatikan. Coba lagi."
          )
        )
      }
    )
  }

  async function handleTest() {
    if (testing) return
    setTesting(true)
    // Rantai promise, bukan try/finally (belum didukung React Compiler).
    await sendTestPush()
      .then(
        ({ sent, failed }) => {
          const failedText = failed > 0 ? `, ${failed} gagal` : ""
          if (sent > 0) {
            toast.success(
              `Notifikasi uji dikirim ke ${sent} perangkat${failedText}`
            )
          } else {
            toast.error(`Notifikasi uji tidak terkirim (${failed} gagal)`)
          }
        },
        (error: unknown) => {
          toast.error(errorMessage(error, "Notifikasi uji gagal dikirim."))
        }
      )
      .finally(() => setTesting(false))
  }

  return (
    <>
      <h2 className="px-1 pt-6 pb-2 text-sm font-semibold tracking-wider text-zinc-600 uppercase">
        Notifikasi
      </h2>
      <div className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <label className="flex min-h-14 w-full items-center gap-4 px-4 py-3">
          <BellRingIcon className="size-6 shrink-0 text-zinc-600" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-base text-zinc-900">
              Notifikasi di HP ini
            </span>
            <span className="block text-sm text-zinc-600">
              {push.busy ? "Memproses…" : STATUS_LABEL[push.status]}
            </span>
          </span>
          <Switch
            checked={on}
            disabled={!toggleable || push.busy}
            onCheckedChange={handleToggle}
          />
        </label>
        {on && (
          <button
            type="button"
            onClick={() => void handleTest()}
            disabled={testing}
            aria-busy={testing || undefined}
            className="flex min-h-14 w-full items-center gap-4 px-4 py-3 active:bg-zinc-50 disabled:active:bg-white"
          >
            {testing ? (
              <Loader2Icon
                className="size-6 shrink-0 animate-spin text-zinc-600"
                aria-hidden
              />
            ) : (
              <SendIcon className="size-6 shrink-0 text-zinc-600" aria-hidden />
            )}
            <span className="min-w-0 flex-1 truncate text-left text-base text-zinc-900">
              Kirim notifikasi uji
            </span>
          </button>
        )}
      </div>
      {push.status === "denied" && (
        <p className="px-1 pt-3 text-sm text-zinc-600">
          Izin notifikasi diblokir. Buka pengaturan browser → Izin situs →
          Notifikasi, izinkan untuk aplikasi ini, lalu buka lagi halaman ini.
        </p>
      )}
      {push.status === "unsupported" && (
        <p className="px-1 pt-3 text-sm text-zinc-600">
          {push.unsupportedReason === "ios-not-installed"
            ? "Di iPhone, notifikasi hanya bisa dipakai dari aplikasi yang terpasang. Tambahkan ke Layar Utama dulu (Bagikan → Tambahkan ke Layar Utama), lalu buka aplikasi dari ikonnya."
            : "Browser ini tidak mendukung notifikasi. Pakai Chrome versi terbaru."}
        </p>
      )}
    </>
  )
}
