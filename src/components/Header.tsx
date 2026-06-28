import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { Badge } from "./ui";
import { LiveProgressBar } from "./LiveProgressBar";

interface HeaderProps {
  electionStatus?: {
    status: string;
    resultsPublished: boolean;
  };
  votingProgress?: {
    voted: number;
    total: number;
    percentage: number;
  };
}

export function Header({ electionStatus, votingProgress }: HeaderProps) {
  const location = useLocation();
  const { scrollY } = useScroll();
  const [isVisible, setIsVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    const diff = latest - previous;

    // Hide on scroll down, show on scroll up
    if (diff > 0 && latest > 100) {
      setIsVisible(false);
    } else if (diff < 0) {
      setIsVisible(true);
    }

    // Add shadow when scrolled
    setIsScrolled(latest > 10);
  });

  const navLinks = [
    { path: "/", label: "Home" },
    { path: "/principal", label: "Principal Dashboard" },
    { path: "/parents", label: "Parents Console" },
    { path: "/vote", label: "Voting Station" },
  ];

  const getStatusBadge = () => {
    if (!electionStatus) return null;

    const statusMap: Record<string, { label: string; variant: "default" | "accent" | "success" | "warning" }> = {
      DRAFT: { label: "Draft", variant: "default" },
      LIVE: { label: "Live", variant: "accent" },
      ENDED: { label: "Ended", variant: "warning" },
      PUBLISHED: { label: "Published", variant: "success" },
    };

    const config = statusMap[electionStatus.status] || { label: electionStatus.status, variant: "default" as const };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <motion.header
      initial={{ y: 0 }}
      animate={{ y: isVisible ? 0 : -100 }}
      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
      className={`fixed left-0 right-0 top-0 z-50 bg-white transition-shadow duration-300 ${
        isScrolled ? "shadow-soft" : "border-b border-slate-200"
      }`}
      style={{ height: "70px" }}
    >
      <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between px-6 lg:px-8">
        {/* Left Side - Logo and Title */}
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/assets/658433778_1551288993666809_6073842006585461879_n.jpg"
              alt="School Logo"
              className="h-10 w-10 rounded-lg object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div className="hidden sm:block">
              <div className="text-sm font-semibold text-primary tracking-tight">School Election</div>
              <div className="text-xs text-slate-500">Management System</div>
            </div>
          </Link>
        </div>

        {/* Center - Navigation */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path || 
              (link.path !== "/" && location.pathname.startsWith(link.path));
            
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative text-sm font-medium transition-colors duration-200 ${
                  isActive ? "text-primary" : "text-slate-600 hover:text-primary"
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute -bottom-6 left-0 right-0 h-0.5 bg-primary"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Side - Status Badge and Progress */}
        <div className="flex items-center gap-4">
          {votingProgress && electionStatus?.status === "LIVE" && (
            <LiveProgressBar
              voted={votingProgress.voted}
              total={votingProgress.total}
              percentage={votingProgress.percentage}
            />
          )}
          {getStatusBadge()}
        </div>
      </div>
    </motion.header>
  );
}
