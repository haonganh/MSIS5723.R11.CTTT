import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatShortRate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AvailabilityResponse, AvailabilitySlot } from '@/types/contracts';

export interface SelectedSlotRange {
  courtCode: string;
  startHour: number;
  endHour: number; // exclusive
}

interface CourtGridProps {
  availability: AvailabilityResponse;
  selectedDate: string;
  onDateChange: (date: string) => void;
  showEarlierHours: boolean;
  onToggleHours: () => void;
  selection: SelectedSlotRange | null;
  onSelectSlot: (courtCode: string, slot: AvailabilitySlot) => void;
}

export function CourtGrid({
  availability,
  selectedDate,
  onDateChange,
  showEarlierHours,
  onToggleHours,
  selection,
  onSelectSlot,
}: CourtGridProps) {
  const earlierHours = availability.hours.filter((h) => h < 15);
  const afternoonHours = availability.hours.filter((h) => h >= 15);
  const visibleHours = showEarlierHours
    ? earlierHours.length > 0
      ? earlierHours
      : availability.hours
    : afternoonHours.length > 0
      ? afternoonHours
      : availability.hours;

  return (
    <div className="rc-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-bold text-[#142E29]">Court availability</h2>
        <div className="flex items-center gap-2">
          <label htmlFor="availability-date" className="sr-only">
            Select play date
          </label>
          <input
            id="availability-date"
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="h-[42px] rounded-[10px] border border-[#DCE4DF] bg-white px-3.5 text-[14px] font-medium text-[#142E29] focus:border-[#00694E] focus:outline-none focus:ring-2 focus:ring-[#00694E]/20"
          />
        </div>
      </div>

      <div className="mt-5 overflow-x-auto pb-2">
        <div className="min-w-[600px]">
          {/* Header row */}
          <div
            className="grid items-center gap-2.5 pb-2.5"
            style={{
              gridTemplateColumns: `96px repeat(${visibleHours.length}, minmax(70px, 1fr))`,
            }}
          >
            <span className="text-center text-[13px] font-bold text-[#5C706A]">Start</span>
            {visibleHours.map((h) => (
              <span
                key={h}
                className="text-center text-[13px] font-bold text-[#5C706A] tabular-nums"
              >
                {String(h).padStart(2, '0')}:00
              </span>
            ))}
          </div>

          {/* Court rows */}
          <div className="flex flex-col gap-2.5">
            {availability.courts.map((court) => {
              const slotMap = new Map(court.slots.map((s) => [s.startHour, s]));
              return (
                <div
                  key={court.courtCode}
                  className="grid items-center gap-2.5"
                  style={{
                    gridTemplateColumns: `96px repeat(${visibleHours.length}, minmax(70px, 1fr))`,
                  }}
                >
                  <div className="pr-2 text-center text-[13px] font-bold text-[#5C706A]">
                    {court.name}
                  </div>
                  {visibleHours.map((h) => {
                    const slot = slotMap.get(h);
                    if (!slot) {
                      return (
                        <div
                          key={h}
                          className="flex h-[48px] items-center justify-center rounded-[10px] bg-[#F1F3F2] text-[13px] text-[#8D9C97]"
                        >
                          —
                        </div>
                      );
                    }

                    const isSelected =
                      selection !== null &&
                      selection.courtCode === court.courtCode &&
                      h >= selection.startHour &&
                      h < selection.endHour;

                    if (slot.status === 'maintenance') {
                      return (
                        <button
                          key={h}
                          type="button"
                          disabled
                          title={`${court.name} is under maintenance`}
                          aria-label={`${court.name} ${String(h).padStart(2, '0')}:00 maintenance`}
                          className="rc-maintenance-cell flex h-[48px] items-center justify-center rounded-[10px] text-[13px] font-medium text-[#7D8C87] cursor-not-allowed"
                        >
                          —
                        </button>
                      );
                    }

                    if (slot.status === 'busy') {
                      return (
                        <button
                          key={h}
                          type="button"
                          disabled
                          title="Already reserved"
                          aria-label={`${court.name} ${String(h).padStart(2, '0')}:00 busy`}
                          className="flex h-[48px] items-center justify-center rounded-[10px] bg-[#ECEFED] text-[13px] font-medium text-[#6C7E78] cursor-not-allowed"
                        >
                          Busy
                        </button>
                      );
                    }

                    if (slot.status !== 'available' || slot.hourlyRate === null) {
                      const label =
                        slot.status === 'past'
                          ? 'Past'
                          : slot.status === 'closed'
                            ? '—'
                            : 'N/A';
                      return (
                        <button
                          key={h}
                          type="button"
                          disabled
                          title={slot.reason ?? 'Unavailable'}
                          aria-label={`${court.name} ${String(h).padStart(2, '0')}:00 ${label}`}
                          className="flex h-[48px] items-center justify-center rounded-[10px] bg-[#F2F4F3] text-[12px] font-medium text-[#8C9B96] cursor-not-allowed"
                        >
                          {label}
                        </button>
                      );
                    }

                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => onSelectSlot(court.courtCode, slot)}
                        aria-pressed={isSelected}
                        aria-label={`${court.name} ${String(h).padStart(2, '0')}:00 to ${String(h + 1).padStart(2, '0')}:00, ${slot.hourlyRate} VND${isSelected ? ', selected' : ''}`}
                        className={cn(
                          'flex h-[48px] items-center justify-center rounded-[10px] text-[13px] font-bold transition-colors cursor-pointer tabular-nums',
                          isSelected
                            ? 'bg-[#00694E] text-white shadow-xs hover:bg-[#005740]'
                            : 'bg-[#DFF2EA] text-[#00694E] hover:bg-[#CBEADC]'
                        )}
                      >
                        {isSelected ? (
                          <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                        ) : (
                          formatShortRate(slot.hourlyRate)
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="mt-4 text-[13px] text-[#5C706A]">
        Each cell is one hour · Prices in VND · — Maintenance
      </p>

      {earlierHours.length > 0 && afternoonHours.length > 0 && (
        <div className="mt-4">
          <Button type="button" variant="outline" onClick={onToggleHours}>
            {showEarlierHours ? 'Afternoon hours' : 'Earlier hours'}
          </Button>
        </div>
      )}
    </div>
  );
}
