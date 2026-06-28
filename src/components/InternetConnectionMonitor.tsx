import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { WifiOff, RefreshCw } from "lucide-react";
import { Button } from "./ui";

export function InternetConnectionMonitor() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleRetry = async () => {
    setIsRetrying(true);
    // Simulate a connection check
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsRetrying(false);
  };

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed top-[70px] left-0 right-0 z-40 bg-warning-50 border-b border-warning-200 px-6 py-3"
        >
          <div className="mx-auto max-w-[1400px] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning-100">
                <WifiOff className="w-4 h-4 text-warning-700" />
              </div>
              <div>
                <div className="text-sm font-semibold text-warning-800">Connection Lost</div>
                <div className="text-xs text-warning-600">Some online features may not be available.</div>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRetry}
              disabled={isRetrying}
              leftIcon={isRetrying ? null : <RefreshCw className={`w-4 h-4 ${isRetrying ? 'animate-spin' : ''}`} />}
            >
              {isRetrying ? "Retrying..." : "Retry Connection"}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
