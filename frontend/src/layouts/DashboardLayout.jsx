import { useState } from 'react';
import { Bell, PanelLeftOpen, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/layout/Sidebar';

const roleLabel = {
  admin: 'Admin',
  tentor: 'Tentor',
  siswa: 'Siswa',
};

export default function DashboardLayout({ children }) {
  const { user } = useAuth();
  const role = user?.role;
  const name = user?.nama ?? (role === 'admin' ? 'Admin' : roleLabel[role] ?? 'Pengguna');
  const detail = role === 'siswa' ? user?.kelas ?? 'Siswa' : roleLabel[role] ?? 'Pengguna';
  const avatarClass = role === 'tentor'
    ? 'bg-orange-100 text-orange-600'
    : 'bg-blue-100 text-blue-600';
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);

  return (
    <div className="flex h-screen w-screen bg-gray-50 font-sans overflow-hidden">
      <Sidebar
        role={role}
        open={isSidebarOpen}
        desktopOpen={isDesktopSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onCollapse={() => {
          setIsSidebarOpen(false);
          setIsDesktopSidebarOpen(false);
        }}
      />

      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="h-16 sm:h-20 bg-white border-b border-gray-200 flex items-center justify-between px-3 sm:px-6 lg:px-8 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Buka sidebar"
              title="Buka sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-600 lg:hidden"
            >
              <PanelLeftOpen className="w-5 h-5" />
            </button>
            {!isDesktopSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsDesktopSidebarOpen(true)}
                aria-label="Buka sidebar"
                title="Buka sidebar"
                className="hidden h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-blue-600 lg:flex"
              >
                <PanelLeftOpen className="w-5 h-5" />
              </button>
            )}
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-4">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold sm:h-10 sm:w-10 ${avatarClass}`}>
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="max-w-28 truncate text-sm font-bold text-gray-800 sm:max-w-48">{name}</p>
                <p className="hidden text-xs text-gray-500 sm:block">{detail}</p>
              </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
