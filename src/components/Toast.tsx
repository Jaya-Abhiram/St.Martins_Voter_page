import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, AlertTriangle, XCircle, Info, X } from "lucide-react";

type ToastVariant = "success" | "warning" | "error" | "info";

interface Toast {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

interface ToastContextType {
  showToast: (variant: ToastVariant, title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((variant: ToastVariant, title: string, description?: string) => {
    const id = Math.random().toString(36).substring(7);
    const toast: Toast = { id, variant, title, description };
    
    setToasts((prev) => [...prev, toast]);
    
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const icons = {
    success: <CheckCircle className="w-5 h-5" />,
    warning: <AlertTriangle className="w-5 h-5" />,
    error: <XCircle className="w-5 h-5" />,
    info: <Info className="w-5 h-5" />
  };

  const colors = {
    success: {
      bg: "bg-success-50",
      border: "border-success-200",
      icon: "text-success-600",
      title: "text-success-800",
      description: "text-success-600"
    },
    warning: {
      bg: "bg-warning-50",
      border: "border-warning-200",
      icon: "text-warning-600",
      title: "text-warning-800",
      description: "text-warning-600"
    },
    error: {
      bg: "bg-danger-50",
      border: "border-danger-200",
      icon: "text-danger-600",
      title: "text-danger-800",
      description: "text-danger-600"
    },
    info: {
      bg: "bg-accent-50",
      border: "border-accent-200",
      icon: "text-accent-600",
      title: "text-accent-800",
      description: "text-accent-600"
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-[80px] right-6 z-50 flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => {
            const color = colors[toast.variant];
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 100, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 100, scale: 0.9 }}
                transition={{ duration: 0.3 }}
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${color.bg} ${color.border} p-4 shadow-lg max-w-md`}
              >
                <div className={`flex-shrink-0 ${color.icon}`}>
                  {icons[toast.variant]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-semibold ${color.title}`}>
                    {toast.title}
                  </div>
                  {toast.description && (
                    <div className={`mt-1 text-sm ${color.description}`}>
                      {toast.description}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => removeToast(toast.id)}
                  className={`flex-shrink-0 ${color.icon} opacity-60 hover:opacity-100 transition-opacity`}
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
