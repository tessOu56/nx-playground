import {
  Alert,
  AlertDescription,
  AlertTitle,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@nx-playground/ui-components';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  analyzeCatalogEvents,
  fetchAllCatalogEvents,
} from '../lib/catalogMarketAnalysis';

function CountTable({
  title,
  rows,
  emptyLabel,
}: {
  title: string;
  rows: Array<{ label: string; count: number }>;
  emptyLabel: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-base'>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className='text-sm text-text-secondary'>{emptyLabel}</p>
        ) : (
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b border-border-primary text-left text-text-secondary'>
                <th className='pb-2 font-medium'>項目</th>
                <th className='pb-2 font-medium text-right'>筆數</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.label} className='border-b border-border-primary/60'>
                  <td className='py-2 pr-4'>{row.label}</td>
                  <td className='py-2 text-right tabular-nums'>{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

export function MarketAnalysisPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['market-analysis', 'listEvents'],
    queryFn: async () => {
      const events = await fetchAllCatalogEvents();
      return analyzeCatalogEvents(events);
    },
    staleTime: 60_000,
  });

  const overlapPreview = useMemo(
    () => data?.overlapWithMetalcraft.slice(0, 20) ?? [],
    [data]
  );

  return (
    <div className='mx-auto max-w-5xl space-y-6'>
      <header>
        <h1 className='text-2xl font-semibold text-text-primary'>
          市場／競品概覽
        </h1>
        <p className='mt-2 max-w-3xl text-sm text-text-secondary'>
          由 <code className='text-xs'>listEvents</code> 彙總台北／東京 fixture
          與目錄活動。僅顯示筆數與粗分類，不做精準市占或收益推論。
        </p>
      </header>

      {isError && (
        <Alert variant='destructive'>
          <AlertTitle>無法載入活動目錄</AlertTitle>
          <AlertDescription className='space-y-2'>
            <p>{error instanceof Error ? error.message : String(error)}</p>
            <button
              type='button'
              className='text-sm underline'
              onClick={() => refetch()}
            >
              重試
            </button>
          </AlertDescription>
        </Alert>
      )}

      <div className='grid gap-4 sm:grid-cols-3'>
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-text-secondary'>
              目錄活動總數
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-3xl font-semibold tabular-nums'>
              {isLoading ? '…' : (data?.totalEvents ?? 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-text-secondary'>
              Metalcraft／Plinth 主辦
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-3xl font-semibold tabular-nums'>
              {isLoading ? '…' : (data?.metalcraftOwnedCount ?? 0)}
            </p>
            <p className='mt-1 text-xs text-text-secondary'>
              source=metalcraft 或 organizer 含 Metalcraft／Plinth
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-text-secondary'>
              與主辦檔期重疊（外部）
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-3xl font-semibold tabular-nums'>
              {isLoading ? '…' : (data?.overlapWithMetalcraft.length ?? 0)}
            </p>
            <p className='mt-1 text-xs text-text-secondary'>
              依 startDate／endDate 區間交集計數
            </p>
          </CardContent>
        </Card>
      </div>

      {isFetching && !isLoading && (
        <p className='text-xs text-text-secondary'>更新中…</p>
      )}

      {data && (
        <div className='grid gap-4 lg:grid-cols-2'>
          <CountTable
            title='依 region'
            rows={data.byRegion}
            emptyLabel='沒有 region 欄位可彙總。'
          />
          <CountTable
            title='依 startDate 月份（UTC）'
            rows={data.byMonth}
            emptyLabel='沒有可解析的 startDate。'
          />
          <CountTable
            title='依 event.data.category'
            rows={data.byCategory}
            emptyLabel='fixture 未填 category。'
          />
          <CountTable
            title='依 tags（頂層 tags 與 data.tags）'
            rows={data.byTag}
            emptyLabel='沒有 tags。'
          />
        </div>
      )}

      {data && overlapPreview.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>
              檔期重疊（非 Metalcraft 活動 × 前 20 筆）
            </CardTitle>
          </CardHeader>
          <CardContent>
            <table className='w-full text-sm'>
              <thead>
                <tr className='border-b border-border-primary text-left text-text-secondary'>
                  <th className='pb-2 font-medium'>活動</th>
                  <th className='pb-2 font-medium text-right'>
                    重疊 Metalcraft 檔期數
                  </th>
                </tr>
              </thead>
              <tbody>
                {overlapPreview.map(row => (
                  <tr
                    key={row.eventId}
                    className='border-b border-border-primary/60'
                  >
                    <td className='py-2 pr-4'>
                      <span className='font-medium'>{row.title}</span>
                      <span className='mt-0.5 block text-xs text-text-secondary'>
                        {row.eventId}
                      </span>
                    </td>
                    <td className='py-2 text-right tabular-nums'>
                      {row.overlappingMetalcraftCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.overlapWithMetalcraft.length > overlapPreview.length && (
              <p className='mt-3 text-xs text-text-secondary'>
                另有{' '}
                {data.overlapWithMetalcraft.length - overlapPreview.length}{' '}
                筆未列出。
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}