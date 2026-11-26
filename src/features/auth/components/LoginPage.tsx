import { InstallAppCard } from "./InstallAppCard"
import { LoginForm } from "./LoginForm"

export function LoginPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <LoginForm />
      <div className="mt-auto">
        <InstallAppCard />
      </div>
    </div>
  )
}
