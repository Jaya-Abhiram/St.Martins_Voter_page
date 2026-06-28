import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { FileText, CheckCircle, AlertTriangle, UserCheck, Ban, Gavel } from "lucide-react";

const sections = [
  {
    icon: CheckCircle,
    title: "Acceptance of Terms",
    content: "By accessing or using the School Election Management System, you agree to be bound by these Terms of Use. If you do not agree with any part of these terms, you must not use the system.",
  },
  {
    icon: UserCheck,
    title: "User Responsibilities",
    content: "Users must: (a) provide accurate and complete information during registration, (b) maintain the confidentiality of their credentials, (c) use the system only for its intended purpose of conducting school elections, and (d) comply with all applicable school policies and laws.",
  },
  {
    icon: AlertTriangle,
    title: "Prohibited Activities",
    content: "Users are strictly prohibited from: (a) attempting to vote more than once, (b) tampering with vote records or election data, (c) accessing another user's account without authorization, (d) introducing malware or disrupting system operations, or (e) using the system for any unlawful purpose.",
  },
  {
    icon: Ban,
    title: "Vote Integrity & Anonymity",
    content: "Each eligible voter may cast exactly one ballot per election. Votes are recorded anonymously and cannot be linked back to individual voters. Any attempt to compromise ballot secrecy or vote integrity will result in immediate disqualification and disciplinary action.",
  },
  {
    icon: Gavel,
    title: "Limitation of Liability",
    content: "Medicing Automations and Technologies Pvt Ltd shall not be liable for any indirect, incidental, or consequential damages arising from the use or inability to use the election system. The school assumes responsibility for the proper administration of its elections.",
  },
];

export function TermsOfUsePage() {
  return (
    <Layout>
      <div className="w-full">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
          className="mb-10 rounded-2xl border border-slate-200/60 bg-white p-8 md:p-12 shadow-soft-lg"
        >
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-6 h-6 text-primary" />
            <div className="section-label">Terms of Use</div>
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-primary md:text-4xl">
            Terms of Use
          </h1>
          <p className="mt-3 text-sm text-slate-400">
            Last updated: June 2026
          </p>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-500">
            These Terms of Use govern your access to and use of the School Election Management System
            provided by Medicing Automations and Technologies Pvt Ltd. By using the system, you
            acknowledge that you have read, understood, and agree to be bound by these terms.
          </p>
        </motion.div>

        <div className="grid gap-6">
          {sections.map((section, index) => {
            const Icon = section.icon;
            return (
              <motion.div
                key={section.title}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1 * (index + 1), ease: [0.25, 0.1, 0.25, 1] }}
                className="rounded-2xl border border-slate-200/60 bg-white p-6 md:p-8 shadow-soft-lg"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-primary">{section.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">{section.content}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}