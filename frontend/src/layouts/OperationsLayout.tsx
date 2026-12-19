import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/Sidebar';

export function OperationsLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F2] text-[#142E29] lg:flex-row">
      <Sidebar />
      <main className="min-w-0 flex-1 px-5 py-7 sm:px-9 sm:py-8 lg:px-11">
        <div className="mx-auto max-w-[1160px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

