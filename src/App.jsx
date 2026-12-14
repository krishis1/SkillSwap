import React, { useState } from 'react';
import { SkillSwapProvider, useSkillSwap } from './context/SkillSwapContext.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import Sidebar from './components/Sidebar.jsx';
import ToastContainer from './components/ToastContainer.jsx';
import TopBar from './components/TopBar.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import LeaderboardPage from './pages/LeaderboardPage.jsx';
import MarketplacePage from './pages/MarketplacePage.jsx';
import MentorDeskPage from './pages/MentorDeskPage.jsx';
import MySessionsPage from './pages/MySessionsPage.jsx';
import WalletPage from './pages/WalletPage.jsx';

function SkillSwapShell() {
  const { resetDemo, isTransitioning } = useSkillSwap();
  const [activeTab, setActiveTab] = useState('marketplace');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-zinc-950 transition-colors dark:bg-[#09090B] dark:text-zinc-50">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onRequestReset={() => setResetOpen(true)}
        showOptionalNav
      />

      <div className={`transition-all duration-200 ${sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
        <TopBar
          onOpenMobileNav={() => setMobileOpen(true)}
          onOpenWallet={() => setActiveTab('wallet')}
          showThemeToggle
        />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          {isTransitioning ? (
            <div className="space-y-4 py-6" aria-busy="true" aria-label="Resetting demo environment">
              <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-3.5 shadow-sm dark:border-zinc-800 dark:bg-[#18181B]">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent dark:border-violet-400" />
                <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  Resetting demo environment...
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-48 animate-pulse rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-[#18181B]"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'marketplace' && (
                <MarketplacePage
                  onNavigateToSessions={() => setActiveTab('sessions')}
                  onNavigateToWallet={() => setActiveTab('wallet')}
                  onNavigateToMentor={() => setActiveTab('mentor')}
                />
              )}
              {activeTab === 'sessions' && (
                <MySessionsPage onNavigateToMarketplace={() => setActiveTab('marketplace')} />
              )}
              {activeTab === 'wallet' && <WalletPage showCsvExport />}
              {activeTab === 'mentor' && <MentorDeskPage />}
              {activeTab === 'calendar' && <CalendarPage />}
              {activeTab === 'leaderboard' && <LeaderboardPage />}
            </>
          )}
        </main>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset Demo Data?"
        description="This clears all localStorage edits and restores the 5 demo members, 15 skill offers, and seeded escrow/ledger scenarios using the current real time."
        confirmLabel="Reset Demo"
        variant="amber"
        onConfirm={() => {
          resetDemo();
          setResetOpen(false);
          setActiveTab('marketplace');
        }}
        onClose={() => setResetOpen(false)}
      />

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <SkillSwapProvider>
      <SkillSwapShell />
    </SkillSwapProvider>
  );
}
