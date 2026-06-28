import { motion } from "framer-motion";

interface LiveProgressBarProps {
  voted: number;
  total: number;
  percentage: number;
}

export function LiveProgressBar({ voted, total, percentage }: LiveProgressBarProps) {
  return (
    <div className="flex items-center gap-4 bg-white rounded-xl px-4 py-2.5 border border-slate-200 shadow-sm">
      <div className="flex flex-col">
        <span className="text-xs font-medium text-slate-500">Students Voted</span>
        <span className="text-sm font-semibold text-primary">
          {voted} / {total}
        </span>
      </div>
      <div className="h-8 w-px bg-slate-200" />
      <div className="flex flex-col flex-1 min-w-[120px]">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-slate-500">Progress</span>
          <span className="text-xs font-semibold text-accent">{percentage}%</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="h-full bg-gradient-to-r from-accent to-accent-600 rounded-full"
          />
        </div>
      </div>
    </div>
  );
}
