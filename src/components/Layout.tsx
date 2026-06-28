import { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { InternetConnectionMonitor } from "./InternetConnectionMonitor";

interface LayoutProps {
  children: ReactNode;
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

export function Layout({ children, electionStatus, votingProgress }: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header electionStatus={electionStatus} votingProgress={votingProgress} />
      <InternetConnectionMonitor />
      
      <main className="flex-1 pt-[70px]">
        <div className="mx-auto max-w-[1400px] px-6 py-8 lg:px-8">
          {children}
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
