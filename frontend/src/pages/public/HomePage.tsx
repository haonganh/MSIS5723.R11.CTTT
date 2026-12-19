import { useCallback, useEffect, useState } from 'react';
import { Hero } from '@/components/Hero';
import { StatCards } from '@/components/StatCards';
import { ErrorState, LoadingState } from '@/components/AsyncState';
import { getHomeSummaryApi } from '@/api/courts.api';
import { toApiError } from '@/api/http';
import { formatVnd } from '@/lib/format';
import type { HomeSummary } from '@/types/contracts';

export function HomePage() {
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHomeSummaryApi();
      setSummary(data);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <div className="space-y-6">
      <Hero
        eyebrow={`INDOOR BADMINTON  /  ${summary?.openingHoursLabel ?? '06:00 – 22:00'}`}
        titleLine1="Pick your court."
        titleLine2="Own the rally."
        subtitle="Choose a time, reserve your court and pay at reception."
        ctaLabel="Find a court →"
        ctaTo="/courts"
      />

      {loading ? (
        <LoadingState message="Loading court availability summary..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadSummary()} />
      ) : summary ? (
        <StatCards
          items={[
            { label: 'Courts open', value: summary.courtsOpen, highlight: true },
            { label: 'Weekdays from', value: formatVnd(summary.weekdayMinRate) },
            { label: 'Weekends from', value: formatVnd(summary.weekendMinRate) },
            { label: 'Payment', value: summary.paymentLabel },
          ]}
        />
      ) : null}
    </div>
  );
}

