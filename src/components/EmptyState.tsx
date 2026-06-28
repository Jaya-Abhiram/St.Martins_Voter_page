import { ReactNode } from "react";
import { motion } from "framer-motion";
import { Button } from "./ui";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: "primary" | "secondary" | "ghost" | "danger";
  };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center"
    >
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-slate-200">
        <div className="text-slate-400">
          {icon}
        </div>
      </div>
      <h3 className="mb-3 text-xl font-semibold text-primary tracking-tight">{title}</h3>
      <p className="mb-8 max-w-md text-sm leading-relaxed text-slate-500">{description}</p>
      {action && (
        <Button variant={action.variant || "primary"} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </motion.div>
  );
}
