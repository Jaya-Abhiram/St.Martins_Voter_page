import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes
} from "react";
import { motion } from "framer-motion";
import { classNames } from "../lib/classNames";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-primary">
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px] flex-col px-4 py-6 md:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}

export function TopBar({
  title,
  subtitle,
  action
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-slate-200/60 bg-white px-6 py-5 shadow-soft md:flex-row md:items-center md:justify-between">
      <div>
        <div className="section-label mb-2">School Election Management</div>
        <h1 className="text-2xl font-semibold text-primary md:text-3xl tracking-tight">{title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500 md:text-base leading-relaxed">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function Card({
  children,
  className,
  hover = false
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  const Component = hover ? motion.div : "div";
  const props = hover
    ? {
        initial: { scale: 1 },
        whileHover: { scale: 1.01 },
        transition: { duration: 0.2 }
      }
    : {};

  return (
    <Component
      {...props}
      className={classNames("card-base p-6", className)}
    >
      {children}
    </Component>
  );
}

export function Button({
  children,
  variant = "primary",
  className,
  leftIcon,
  rightIcon,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}) {
  const variants: Record<string, string> = {
    primary: "button-primary",
    secondary: "button-secondary",
    ghost: "button-ghost",
    danger: "button-danger"
  };

  return (
    <motion.button
      {...props}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.98, transition: { duration: 0.1 } }}
      className={classNames(variants[variant], className)}
    >
      {leftIcon && <span className="mr-2">{leftIcon}</span>}
      {children}
      {rightIcon && <span className="ml-2">{rightIcon}</span>}
    </motion.button>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={classNames("input-base", props.className)}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={classNames("input-base resize-none", props.className)}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={classNames("input-base cursor-pointer", props.className)}
    />
  );
}

export function Badge({
  children,
  variant = "default"
}: {
  children: ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "accent";
}) {
  const variants: Record<string, string> = {
    default: "bg-slate-100 text-slate-700",
    success: "bg-success-50 text-success-700",
    warning: "bg-warning-50 text-warning-700",
    danger: "bg-danger-50 text-danger-700",
    accent: "bg-accent-50 text-accent-700"
  };

  return <span className={classNames("badge-base", variants[variant])}>{children}</span>;
}

export function StatCard({
  label,
  value,
  hint,
  trend
}: {
  label: string;
  value: string | number;
  hint?: string;
  trend?: "up" | "down" | "neutral";
}) {
  return (
    <Card hover>
      <div className="text-sm font-medium text-slate-500">{label}</div>
      <div className="mt-3 text-3xl font-semibold text-primary tracking-tight">{value}</div>
      {hint && <div className="mt-2 text-xs text-slate-400">{hint}</div>}
      {trend && (
        <div className="mt-2 flex items-center gap-1 text-xs">
          {trend === "up" && (
            <span className="text-success-600">↑</span>
          )}
          {trend === "down" && (
            <span className="text-danger-600">↓</span>
          )}
          <span className="text-slate-500">
            {trend === "neutral" ? "—" : trend === "up" ? "Positive trend" : "Negative trend"}
          </span>
        </div>
      )}
    </Card>
  );
}

export function Divider() {
  return <div className="h-px bg-slate-200/60" />;
}

export function Spinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8"
  };

  return (
    <div className={classNames("animate-spin rounded-full border-2 border-slate-200 border-t-accent", sizes[size])} />
  );
}
