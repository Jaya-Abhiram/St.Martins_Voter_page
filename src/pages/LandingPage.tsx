import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, Button } from "../components/ui";
import { Layout } from "../components/Layout";
import { Shield, Users, Vote, ArrowRight } from "lucide-react";

const portals = [
  {
    title: "Principal Portal",
    description: "Secure election control, candidate management, live participation tracking, and results publishing.",
    href: "/principal/login",
    icon: Shield,
    color: "bg-primary"
  },
  {
    title: "Parents Portal",
    description: "Public election status during voting and polished results after publication.",
    href: "/parents",
    icon: Users,
    color: "bg-accent"
  },
  {
    title: "Voting Station",
    description: "Fast, guided student verification and ballot submission for the principal's laptop.",
    href: "/vote",
    icon: Vote,
    color: "bg-success"
  }
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 }
};

export function LandingPage() {
  return (
    <Layout>
      <div className="w-full">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
          className="mb-10 rounded-2xl border border-slate-200/60 bg-white p-8 md:p-12 shadow-soft-lg"
        >
          <div className="section-label mb-4">School Election Management System</div>
          <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <div>
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-primary md:text-6xl leading-[1.1]">
                A clean, secure voting experience for principals and parents.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-500 md:text-lg">
                Built for a controlled desktop voting station with strong validation, duplicate protection,
                and a professional results experience.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link to="/vote">
                <Button variant="primary" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Open Voting Station
                </Button>
              </Link>
              <Link to="/parents">
                <Button variant="ghost">Parents Portal</Button>
              </Link>
            </div>
          </div>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-6 md:grid-cols-3"
        >
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <motion.div key={portal.title} variants={itemVariants}>
                <Link to={portal.href} className="block h-full">
                  <Card hover className="h-full p-0 overflow-hidden group">
                    <div className="p-6">
                      <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${portal.color} text-white mb-4 group-hover:scale-110 transition-transform duration-300`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <h2 className="text-xl font-semibold text-primary tracking-tight">{portal.title}</h2>
                      <p className="mt-3 text-sm leading-relaxed text-slate-500">{portal.description}</p>
                      <div className="mt-6 flex items-center text-sm font-medium text-accent group-hover:translate-x-1 transition-transform duration-300">
                        Enter Portal
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </div>
                    </div>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </Layout>
  );
}
