import { useState, type FormEvent } from "react";
import { useAuth } from "../../../shared/providers/AuthProvider";
import { useNavigate } from "react-router-dom";
import { showToast } from "../../../shared/components/ui/Toast";

import { post } from "../../../shared/api/httpClient";

export function useLoginViewModel() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [register, setRegister] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (register) await post("/api/v1/auth/register", { email, password });
      const user = await login(email, password);
      showToast("Welcome back!", "success");
      navigate(user.roles.includes("admin") ? "/admin/dashboard" : "/");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Login failed";
      setError(message);
      showToast(message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    email,
    setEmail, register, setRegister,
    password,
    setPassword,
    isLoading,
    error,
    handleSubmit,
  };
}
