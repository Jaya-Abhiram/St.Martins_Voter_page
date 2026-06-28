import { motion } from "framer-motion";
import { Layout } from "../components/Layout";
import { Shield, Lock, Eye, Trash2, Mail, FileText } from "lucide-react";

const sections = [
  {
    icon: Shield,
    title: "Information We Collect",
    content: "We collect only the minimum information necessary to operate the election system: student names, class/section details, and voter credentials (roll numbers). No sensitive personal data such as addresses, phone numbers, or financial information is collected or stored.",
  },
  {
    icon: Lock,
    title: "How We Use Your Information",
    content: "Collected information is used solely for: (a) verifying voter eligibility, (b) recording votes without linking identity to ballot choices, (c) generating anonymized election results, and (d) maintaining system audit logs. Data is never sold, shared, or used for marketing.",
  },
  {
    icon: Eye,
    title: "Data Protection",
    content: "We implement industry-standard encryption (AES-256 at rest, TLS 1.3 in transit) and strict access controls. Only authorized school administrators can access voter rolls, and votes are stored separately from voter identities to ensure ballot secrecy.",
  },
  {
    icon: Trash2,
    title: "Data Retention & Deletion",
    content: "Voter data and election records are retained for the current academic year and securely purged after results are finalized and published. Schools may request immediate deletion by contacting their system administrator.",
  },
  {
    icon: Mail,
    title: "Contact Us",
    content: "For privacy-related inquiries, please contact your school's system administrator or reach out to Medicing Automations and Technologies Pvt Ltd at support@medicing.com.",
  },
];

export function PrivacyPolicyPage() {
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
            <div className="section-label">Privacy Policy</div>
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-primary md:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-slate-400">
            Last updated: June 2026
          </p>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-500">
            Medicing Automations and Technologies Pvt Ltd ("we", "our", or "us") is committed to protecting
            your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your
            information when you use our School Election Management System.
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