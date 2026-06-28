import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { apiFetch } from "../lib/api";
import { Button, Card, Input } from "../components/ui";
import { Layout } from "../components/Layout";
import { Shield, Lock, User, ArrowRight, AlertCircle } from "lucide-react";

export function PrincipalLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("principal");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ authenticated: boolean }>("/api/principal/me")
      .then(() => navigate("/principal", { replace: true }))
      .catch(() => undefined);
  }, [navigate]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
      navigate("/principal", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <div className="grid min-h-[60vh] place-items-center">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
          className="w-full max-w-md"
        >
          <Card className="p-8">
            <div className="flex items-center justify-center mb-6">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/5">
                <Shield className="w-8 h-8 text-primary" />
              </div>
            </div>
            <div className="text-center">
              <div className="section-label mb-2">Principal Portal</div>
              <h1 className="text-3xl font-semibold text-primary tracking-tight">Secure Login</h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-500">
                Authenticate to manage the election, positions, candidates, and result publication.
              </p>
            </div>
            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Username</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-12"
                    placeholder="Enter your username"
                  />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-12"
                    placeholder="Enter your password"
                  />
                </div>
              </div>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-3 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-700"
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}
              <Button type="submit" className="w-full" disabled={loading} rightIcon={loading ? null : <ArrowRight className="w-4 h-4" />}>
                {loading ? "Signing in..." : "Enter Portal"}
              </Button>
            </form>
            <div className="mt-6 text-center">
              <Link to="/" className="text-sm text-slate-500 hover:text-accent transition-colors">
                Return to home
              </Link>
            </div>
          </Card>
        </motion.div>
      </div>
    </Layout>
  );
}
