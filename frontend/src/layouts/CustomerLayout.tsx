import { Outlet } from 'react-router-dom';
import { Header } from '@/components/Header';

export function CustomerLayout() {
  return (
    <div className="min-h-screen bg-[#F4F6F2] text-[#142E29]">
      <Header />
      <main className="mx-auto w-[90%] max-w-[1380px] py-8">
        <Outlet />
      </main>
    </div>
  );
}

