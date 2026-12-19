import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { listManagerPricesApi } from '@/api/manager.api';
import { toApiError } from '@/api/http';
import { formatDateMedium, formatVnd } from '@/lib/format';
import type { PriceRuleItem } from '@/types/contracts';

export function RentalPricesPage() {
  const location = useLocation();
  const initialNotice =
    (location.state as { priceNotice?: string } | null)?.priceNotice ?? null;

  const [rules, setRules] = useState<PriceRuleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listManagerPricesApi();
      setRules(list);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold text-[#142E29]">Rental prices</h1>
          <p className="mt-1 text-[15px] text-[#5C706A]">
            Rate changes apply to new quotes only.
          </p>
        </div>
        <Button asChild>
          <Link to="/manager/prices/new">Add rule</Link>
        </Button>
      </div>

      {initialNotice && <InlineAlert variant="success" message={initialNotice} />}

      {loading ? (
        <LoadingState message="Loading rental price rules..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadRules()} />
      ) : rules.length === 0 ? (
        <EmptyState
          title="No price rules configured"
          description="Add Weekday and Weekend hourly rate rules so customers can get live booking quotes."
          action={
            <Button asChild>
              <Link to="/manager/prices/new">Add rule</Link>
            </Button>
          }
        />
      ) : (
        <div className="rc-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="bg-[#F3F5F3] text-[#5C706A]">
                  <th className="rounded-l-[10px] px-4 py-3 font-bold">Day type</th>
                  <th className="px-4 py-3 font-bold">Time range</th>
                  <th className="px-4 py-3 font-bold">Hourly rate (VND)</th>
                  <th className="px-4 py-3 font-bold">Effective from</th>
                  <th className="rounded-r-[10px] px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EDE9]">
                {rules.map((r) => (
                  <tr key={r.ruleId} className="hover:bg-[#FAFBF9]">
                    <td className="px-4 py-4 font-medium text-[#142E29]">{r.dayType}</td>
                    <td className="px-4 py-4 tabular-nums text-[#142E29]">
                      {r.startTime} – {r.endTime}
                    </td>
                    <td className="px-4 py-4 tabular-nums font-medium text-[#142E29]">
                      {formatVnd(r.hourlyRate)}
                    </td>
                    <td className="px-4 py-4 text-[#142E29]">
                      {formatDateMedium(r.effectiveDate)}
                    </td>
                    <td className="px-4 py-4">
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/manager/prices/${encodeURIComponent(r.ruleId)}/edit`}>
                          Edit rule
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

