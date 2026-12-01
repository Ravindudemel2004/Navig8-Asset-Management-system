import React from "react";
import { clsx } from "clsx";

interface ToastProps {
  message: string;
  type?: "success" | "error" | "warning" | "info";
  onClose?: () => void;
}

export function Toast({ message, type = "info", onClose }: ToastProps) {
  const typeClasses = {
    success: "bg-teal text-on-accent",
    error: "bg-coral text-on-accent",
    warning: "bg-saffron text-ink",
    info: "bg-navy text-on-accent",
  };

  return (
    <div
      className={clsx(
        "flex items-center justify-between gap-2 rounded-lg px-4 py-2 text-white shadow-lg",
        typeClasses[type]
      )}
    >
      <span className="text-sm">{message}</span>
      {onClose && (
        <button onClick={onClose} className="ml-2 font-bold hover:opacity-75">
          &times;
        </button>
      )}
    </div>
  );
}

export function Toaster() {
  const [toasts, setToasts] = React.useState<{
    id: number;
    message: string;
    type?: ToastProps["type"];
  }[]>([]);

  React.useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<ToastProps>;
      const id = Date.now();
      setToasts((prev) =>
        prev.concat({ id, message: customEvent.detail.message, type: customEvent.detail.type })
      );
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    };
    window.addEventListener("show-toast", handler as EventListener);
    return () => window.removeEventListener("show-toast", handler as EventListener);
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
        />
      ))}
    </div>
  );
}

export function showToast(message: string, type: ToastProps["type"] = "info") {
  window.dispatchEvent(
    new CustomEvent("show-toast", { detail: { message, type } })
  );
}