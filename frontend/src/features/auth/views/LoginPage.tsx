import { useLoginViewModel } from "../viewmodels/useLoginViewModel";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/ui/Input";
import { previewEnabled } from "../../../shared/api/preview";

export function LoginPage() {
  const { email, setEmail, register, setRegister, password, setPassword, isLoading, error, handleSubmit } = useLoginViewModel();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Navig8 EFac
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {register ? "Create a student account" : "Sign in to your account"}
          </p>
        </div>
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-600" role="alert">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <Input
              id="email"
              label={previewEnabled && !register ? "Username" : "Email address"}
              type={previewEnabled && !register ? "text" : "email"}
              autoComplete={register ? "email" : "username"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" isLoading={isLoading}>
            {register ? "Create account" : "Sign in"}
          </Button>
        </form>
        <button type="button" onClick={() => setRegister(!register)}>{register ? "Already registered? Sign in" : "Create a student account"}</button>
      </div>
    </div>
  );
}
