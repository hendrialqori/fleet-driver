import { Loader2Icon } from "lucide-react"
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
        <Label htmlFor="username" className="text-[15px] text-zinc-900">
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
          className="h-12 rounded-xl bg-white px-4 text-base md:text-base"
        />
        {usernameError && (
          <p id="username-error" className="text-sm text-destructive">
            {usernameError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password" className="text-[15px] text-zinc-900">
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          enterKeyHint="go"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            clearError()
          }}
          aria-invalid={passwordError ? true : undefined}
          aria-describedby={passwordError ? "password-error" : undefined}
          className="h-12 rounded-xl bg-white px-4 text-base md:text-base"
        />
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
