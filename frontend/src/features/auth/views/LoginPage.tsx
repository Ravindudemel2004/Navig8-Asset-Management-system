import { useLoginViewModel } from "../viewmodels/useLoginViewModel";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/ui/Input";

export function LoginPage() {
  const { email, setEmail, register, setRegister, password, setPassword, isLoading, error, handleSubmit } = useLoginViewModel();

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-deep">
        <picture>
          <source
            type="image/webp"
            srcSet="/images/hero/login-brand-600.webp 600w, /images/hero/login-brand-1200.webp 1200w"
            sizes="50vw"
          />
          <img
            src="/images/hero/login-brand-1200.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            fetchPriority="high"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/50 to-transparent" />
        <div className="relative z-10 flex flex-col justify-end p-12 text-white">
          <img
            src="/images/brand/logo-full-light.svg"
            alt="Navig8 EFac"
            className="h-12 w-auto mb-6 brightness-0 invert"
          />
          <h1 className="font-display text-4xl leading-tight mb-3">
            Campus resources,<br />one place.
          </h1>
          <p className="text-base text-white/80 max-w-sm">
            Discover and book laboratories, study rooms, sports facilities and lecture halls across the Faculty of Engineering.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:text-left">
            <img
              src="/images/brand/logo-mark.svg"
              alt="Navig8"
              className="mx-auto lg:mx-0 h-12 w-auto mb-4"
            />
            <h2 className="text-2xl font-bold text-ink">
              {register ? "Create your account" : "Welcome back"}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {register ? "Join the Faculty of Engineering asset platform" : "Sign in to access your bookings and facilities"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="rounded-md bg-danger-bg p-3 text-sm text-danger" role="alert">
                {error}
              </div>
            )}
            <div className="space-y-4">
              <Input
                id="email"
                label={register ? "Email address" : "Username or email"}
                type={register ? "email" : "text"}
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

          <div className="text-center">
            <button
              type="button"
              onClick={() => setRegister(!register)}
              className="text-sm text-teal hover:underline"
            >
              {register ? "Already registered? Sign in" : "Create a student account"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}