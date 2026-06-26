import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Card } from "../components/ui";

const portals = [
  {
    title: "Principal Portal",
    description: "Secure election control, candidate management, live participation tracking, and results publishing.",
    href: "/principal/login",
    accent: "from-navy to-[#143d6d]"
  },
  {
    title: "Parents Portal",
    description: "Public election status during voting and polished results after publication.",
    href: "/parents",
    accent: "from-[#1E88E5] to-[#5aa9ff]"
  },
  {
    title: "Voting Station",
    description: "Fast, guided student verification and ballot submission for the principal's laptop.",
    href: "/vote",
    accent: "from-slate-800 to-slate-600"
  }
];

export function LandingPage() {
  return (
    <div className="grid min-h-[calc(100vh-2rem)] place-items-center">
      <div className="w-full max-w-7xl">
        <motion.div
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="mb-8 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft md:p-12"
        >
          <div className="section-label mb-4">School Election Management System</div>
          <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <div>
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-navy md:text-6xl">
                A clean, secure voting experience for principals and parents.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 md:text-lg">
                Built for a controlled desktop voting station with strong validation, duplicate protection,
                and a professional results experience.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link
                to="/vote"
                className="inline-flex items-center justify-center rounded-2xl bg-accent px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-[#1976d2]"
              >
                Open Voting Station
              </Link>
              <Link
                to="/parents"
                className="inline-flex items-center justify-center rounded-2xl bg-slate-100 px-5 py-3 text-sm font-medium text-slate-800 transition hover:-translate-y-0.5 hover:bg-slate-200"
              >
                Parents Portal
              </Link>
            </div>
          </div>
        </motion.div>

        <div className="grid gap-5 md:grid-cols-3">
          {portals.map((portal, index) => (
            <motion.div
              key={portal.title}
              initial={{ y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: index * 0.08, duration: 0.35 }}
            >
              <Card className="h-full p-0 overflow-hidden">
                <div className={`h-2 bg-gradient-to-r ${portal.accent}`} />
                <div className="p-6">
                  <h2 className="text-2xl font-semibold text-navy">{portal.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{portal.description}</p>
                  <div className="mt-6">
                    <Link
                      to={portal.href}
                      className="inline-flex items-center rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-200 hover:-translate-y-0.5"
                    >
                      Enter Portal
                    </Link>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
