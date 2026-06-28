import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import App from "./App";
import { ToastProvider } from "./components/Toast";
import { SplashScreen } from "./components/SplashScreen";
import "./index.css";

function Root() {
  const [ready, setReady] = useState(false);

  return (
    <BrowserRouter>
      <ToastProvider>
        <SplashScreen onFinish={() => setReady(true)} />
        <AnimatePresence>
          {ready && (
            <motion.div
              key="app"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
            >
              <App />
            </motion.div>
          )}
        </AnimatePresence>
      </ToastProvider>
    </BrowserRouter>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);