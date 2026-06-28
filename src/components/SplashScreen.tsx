import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const LOADING_STAGES = [
  { label: "Initializing Application...", progress: 15 },
  { label: "Loading Components...", progress: 30 },
  { label: "Connecting to Database...", progress: 50 },
  { label: "Preparing Dashboard...", progress: 65 },
  { label: "Loading Election Data...", progress: 80 },
  { label: "Finalizing Setup...", progress: 92 },
  { label: "Almost Ready...", progress: 98 },
];

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [stageIndex, setStageIndex] = useState(0);
  const [displayProgress, setDisplayProgress] = useState(0);
  const [showReady, setShowReady] = useState(false);
  const [ready, setReady] = useState(false);

  const advance = useCallback(() => {
    setStageIndex((prev) => {
      if (prev < LOADING_STAGES.length - 1) {
        return prev + 1;
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    const stage = LOADING_STAGES[stageIndex];
    const targetProgress = stage.progress;

    const duration = stageIndex === LOADING_STAGES.length - 1 ? 200 : 400 + Math.random() * 300;
    const start = displayProgress;
    const diff = targetProgress - start;
    const startTime = performance.now();

    let frameId: number;

    function animateProgress(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayProgress(Math.round(start + diff * eased));

      if (t < 1) {
        frameId = requestAnimationFrame(animateProgress);
      } else {
        if (stageIndex < LOADING_STAGES.length - 1) {
          const delay = 150 + Math.random() * 200;
          frameId = window.setTimeout(advance, delay);
        } else {
          frameId = window.setTimeout(() => {
            setDisplayProgress(100);
            setShowReady(true);

            window.setTimeout(() => {
              setReady(true);
            }, 400);
          }, 300);
        }
      }
    }

    frameId = requestAnimationFrame(animateProgress);

    return () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      }
    };
  }, [stageIndex]);

  useEffect(() => {
    if (ready) {
      const timeout = setTimeout(onFinish, 200);
      return () => clearTimeout(timeout);
    }
  }, [ready, onFinish]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={ready ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white"
    >
      <div className="flex flex-col items-center px-6 max-w-md w-full">
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
          className="mb-6"
        >
          <img
            src="/assets/658433778_1551288993666809_6073842006585461879_n.jpg"
            alt="School Logo"
            className="h-24 w-24 rounded-2xl object-cover shadow-soft-lg"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
          className="text-xl font-semibold text-primary tracking-tight text-center"
        >
          St. Martin's School
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
          className="mt-1 text-sm text-slate-400 text-center"
        >
          School Election Management System
        </motion.p>

        <div className="mt-10 w-full">
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-accent"
              style={{ width: `${displayProgress}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
          <div className="mt-2 flex justify-between items-center">
            <AnimatePresence mode="wait">
              <motion.span
                key={stageIndex}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="text-xs text-slate-400"
              >
                {LOADING_STAGES[stageIndex]?.label ?? ""}
              </motion.span>
            </AnimatePresence>
            <AnimatePresence mode="wait">
              {showReady ? (
                <motion.span
                  key="ready"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-xs font-medium text-success flex items-center gap-1"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none">
                    <motion.path
                      d="M3 8.5L6.5 12L13 4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.3 }}
                    />
                  </svg>
                  Ready
                </motion.span>
              ) : (
                <motion.span
                  key="progress"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-slate-400 font-mono"
                >
                  {displayProgress}%
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}