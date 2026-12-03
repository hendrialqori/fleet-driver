import { EyeIcon, EyeOffIcon, Loader2Icon } from "lucide-react"
import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { useLogin } from "../hooks/useLogin"

export function LoginForm() {
  const navigate = useNavigate()
  const loginMutation = useLogin()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  const error = loginMutation.error
  const usernameError = error?.fieldError("username")
  const passwordError = error?.fieldError("password")
  const generalError =
    error && !usernameError && !passwordError ? error.message : undefined
  const pending = loginMutation.isPending

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    loginMutation.mutate(
      { username: username.trim(), password },
      { onSuccess: () => navigate("/", { replace: true }) }
    )
  }

  function clearError() {
    if (loginMutation.isError) loginMutation.reset()
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Masuk</h1>
        <p className="mt-1 text-base text-zinc-600">
          Gunakan akun driver dari admin.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="username" className="text-sm text-zinc-900">
          Username
        </Label>
        <Input
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value)
            clearError()
          }}
          aria-invalid={usernameError ? true : undefined}
          aria-describedby={usernameError ? "username-error" : undefined}
          className="h-12 rounded-xl bg-white px-4 text-[16px] md:text-[16px]"
        />
        {usernameError && (
          <p id="username-error" className="text-sm text-destructive">
            {usernameError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password" className="text-sm text-zinc-900">
          Password
        </Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              clearError()
            }}
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? "password-error" : undefined}
            // Tombol "lihat" bawaan Edge disembunyikan: sudah ada tombol sendiri.
            className="h-12 rounded-xl bg-white pr-12 pl-4 text-[16px] md:text-[16px] [&::-ms-reveal]:hidden"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={
              showPassword ? "Sembunyikan password" : "Tampilkan password"
            }
            aria-pressed={showPassword}
            aria-controls="password"
            className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-600 focus-visible:ring-3 focus-visible:ring-primary/30 focus-visible:outline-none active:bg-zinc-100"
          >
            {showPassword ? (
              <EyeOffIcon className="size-5" aria-hidden />
            ) : (
              <EyeIcon className="size-5" aria-hidden />
            )}
          </button>
        </div>
        {passwordError && (
          <p id="password-error" className="text-sm text-destructive">
            {passwordError}
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={pending}
        className="mt-1 h-[50px] rounded-xl text-base font-semibold"
      >
        {pending && <Loader2Icon className="size-5 animate-spin" aria-hidden />}
        Masuk
      </Button>

      {generalError && (
        <p role="alert" className="text-center text-sm text-destructive">
          {generalError}
        </p>
      )}
    </form>
  )
}
