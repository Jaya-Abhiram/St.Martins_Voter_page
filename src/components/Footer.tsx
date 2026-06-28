import { Link } from "react-router-dom";
import { Mail, Shield, Database, Info } from "lucide-react";

export function Footer() {
  const currentYear = new Date().getFullYear();

  const quickLinks = [
    { path: "/", label: "Home" },
    { path: "/principal", label: "Principal Dashboard" },
    { path: "/parents", label: "Parents Console" },
    { path: "/vote", label: "Voting Station" },
  ];

  const adminLinks = [
    { path: "/principal/change-password", label: "Change Principal Password", icon: Shield },
    { path: "/principal", label: "Election Settings", icon: Database },
    { path: "/principal", label: "Database Status", icon: Database },
    { path: "/principal", label: "System Information", icon: Info },
  ];

  const supportLinks = [
    { path: "/", label: "Contact Administrator", icon: Mail },
    { path: "/privacy", label: "Privacy Policy" },
    { path: "/terms", label: "Terms of Use" },
  ];

  return (
    <footer className="mt-auto bg-slate-50 border-t border-slate-200">
      <div className="mx-auto max-w-[1400px] px-6 py-12 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* School Election Management */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-primary tracking-tight">
              School Election Management
            </h3>
            <p className="text-sm leading-relaxed text-slate-500">
              A secure, professional election management system designed for educational institutions to conduct transparent and efficient student elections.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-4 text-sm font-semibold text-primary tracking-tight">Quick Links</h3>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-slate-600 transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Administration */}
          <div>
            <h3 className="mb-4 text-sm font-semibold text-primary tracking-tight">Administration</h3>
            <ul className="space-y-3">
              {adminLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.path}
                    className="flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-primary"
                  >
                    {link.icon && <link.icon className="w-4 h-4" />}
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="mb-4 text-sm font-semibold text-primary tracking-tight">Support</h3>
            <ul className="space-y-3">
              {supportLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.path}
                    className="flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-primary"
                  >
                    {link.icon && <link.icon className="w-4 h-4" />}
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-slate-200">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              © {currentYear} Medicing Automations and Technologies Pvt Ltd.
            </p>
            <p className="text-sm text-slate-400">
              All Rights Reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
