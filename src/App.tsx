import React, { useEffect, useState } from 'react';
import { AppData, SyncStatus, User } from './types';
import { fetchAppData } from './lib/api';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { LoginModal } from './components/LoginModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';

// Views
import { DashboardView } from './components/views/DashboardView';
import { OSView } from './components/views/OSView';
import { QuotesView } from './components/views/QuotesView';
import { ClientsView } from './components/views/ClientsView';
import { VehiclesView } from './components/views/VehiclesView';
import { EquipmentView } from './components/views/EquipmentView';
import { StockView } from './components/views/StockView';
import { SuppliersView } from './components/views/SuppliersView';
import { PurchasesView } from './components/views/PurchasesView';
import { FinancialView } from './components/views/FinancialView';
import { ReportsView } from './components/views/ReportsView';
import { AuditView } from './components/views/AuditView';
import { SettingsView } from './components/views/SettingsView';

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('syncing');
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [currentUser, setCurrentUser] = useState<User>({
    id: 'usr-1',
    name: 'João Técnico',
    role: 'Técnico',
    active: true,
  });

  // Modal controls
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [targetOsId, setTargetOsId] = useState<string | null>(null);

  // Poll data from backend server every 3 seconds for real-time multi-device sync
  const loadData = async () => {
    try {
      const freshData = await fetchAppData();
      setData(freshData);
      setSyncStatus('synced');
    } catch (err) {
      console.error('Data fetch error:', err);
      setSyncStatus('offline');
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#f5f3f4] flex flex-col items-center justify-center p-4">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#041627] mb-3"></div>
        <p className="font-bold text-[#041627] text-sm">Carregando Oficina Pro...</p>
        <p className="text-xs text-[#74777d] mt-1">Conectando ao banco de dados em nuvem</p>
      </div>
    );
  }

  const handleSelectOSFromSearch = (osId: string) => {
    setTargetOsId(osId);
    setCurrentTab('os');
  };

  return (
    <div className="min-h-screen bg-[#f5f3f4] text-[#1b1c1d] flex flex-col font-sans selection:bg-[#5cb8fd]/30">
      {/* Top Bar Header */}
      <Header
        appName={data.settings?.name || 'Metrix Auto'}
        logoUrl={data.settings?.logoUrl || '/logo.png'}
        syncStatus={syncStatus}
        currentUser={currentUser}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
        onOpenSearchModal={() => setIsSearchModalOpen(true)}
      />

      {/* Main Body Layout */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        {/* Desktop Sidebar Navigation */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          userName={currentUser.name}
          userRole={currentUser.role}
          logoUrl={data.settings?.logoUrl || '/logo.png'}
        />

        {/* Dynamic View Content Area */}
        <main className="flex-1 p-3 md:p-6 pb-20 md:pb-6 overflow-y-auto">
          {currentTab === 'dashboard' && (
            <DashboardView
              data={data}
              onSelectTab={setCurrentTab}
              onOpenNewOS={() => setCurrentTab('os')}
              onSelectOS={handleSelectOSFromSearch}
            />
          )}

          {currentTab === 'os' && (
            <OSView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
              targetOsId={targetOsId}
            />
          )}

          {currentTab === 'quotes' && (
            <QuotesView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}

          {currentTab === 'clients' && (
            <ClientsView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}

          {currentTab === 'vehicles' && (
            <VehiclesView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}

          {currentTab === 'equipment' && (
            <EquipmentView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}

          {currentTab === 'stock' && (
            <StockView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}

          {currentTab === 'suppliers' && (
            <SuppliersView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}

          {currentTab === 'purchases' && (
            <PurchasesView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}

          {currentTab === 'financial' && (
            <FinancialView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}

          {currentTab === 'reports' && <ReportsView data={data} />}

          {currentTab === 'audit' && <AuditView data={data} />}

          {currentTab === 'settings' && (
            <SettingsView
              data={data}
              currentUser={currentUser}
              onRefresh={loadData}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Bar Navigation */}
      <BottomNav currentTab={currentTab} onSelectTab={setCurrentTab} />

      {/* Global Modals */}
      {isLoginModalOpen && (
        <LoginModal
          users={data.users || []}
          currentUser={currentUser}
          onSelectUser={(u) => {
            setCurrentUser(u);
            setIsLoginModalOpen(false);
          }}
          onClose={() => setIsLoginModalOpen(false)}
        />
      )}

      {isSearchModalOpen && (
        <GlobalSearchModal
          data={data}
          onClose={() => setIsSearchModalOpen(false)}
          onSelectOS={handleSelectOSFromSearch}
        />
      )}
    </div>
  );
}
