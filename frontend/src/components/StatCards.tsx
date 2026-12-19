import { cn } from '@/lib/utils';

export interface StatCardItem {
  label: string;
  value: string | number;
  highlight?: boolean;
}

export function StatCards({ items }: { items: StatCardItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, idx) => {
        const isDark = item.highlight ?? idx === 0;
        return (
          <div
            key={item.label}
            className={cn(
              'rounded-[17px] px-6 py-5',
              isDark
                ? 'bg-[#064739] text-white'
                : 'border border-[#DCE4DF] bg-white text-[#142E29]'
            )}
          >
            <p className={cn('text-[13px]', isDark ? 'text-[#B8D5CB]' : 'text-[#5C706A]')}>
              {item.label}
            </p>
            <p
              className={cn(
                'mt-2.5 text-[28px] font-bold leading-tight tabular-nums',
                isDark ? 'text-[#CEFC64]' : 'text-[#142E29]'
              )}
            >
              {item.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
