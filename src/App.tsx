import { Navigate, Route, Routes } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { AppShell } from "./components/ui";
import { LandingPage } from "./pages/LandingPage";
import { PrincipalLoginPage } from "./pages/PrincipalLoginPage";
import { PrincipalDashboardPage } from "./pages/PrincipalDashboardPage";
import { VotingPage } from "./pages/VotingPage";
import { ParentsPage } from "./pages/ParentsPage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { TermsOfUsePage } from "./pages/TermsOfUsePage";
import { ChangePasswordPage } from "./pages/ChangePasswordPage";

export default function App() {
  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <Routes>
          <Route
            path="/"
            element={
              <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <LandingPage />
              </motion.div>
            }
          />
          <Route path="/principal/login" element={<PrincipalLoginPage />} />
          <Route path="/principal" element={<PrincipalDashboardPage />} />
          <Route path="/vote" element={<VotingPage />} />
          <Route path="/parents" element={<ParentsPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfUsePage />} />
          <Route path="/principal/change-password" element={<ChangePasswordPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </AppShell>
  );
}
