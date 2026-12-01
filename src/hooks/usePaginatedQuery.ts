import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { PageParams, Paginated } from '@/api/types';
import { nextPageParam, PAGE_SIZE } from '@/lib/queryClient';

/**
 * Infinite list over any paginated endpoint of the contract
 * (`{ data, page, per_page, total }`).
 */
export function usePaginatedQuery<T, P extends PageParams>(
  key: QueryKey,
  fetcher: (params: P) => Promise<Paginated<T>>,
  params: Omit<P, 'page' | 'per_page'>,
) {
  const query = useInfiniteQuery({
    queryKey: [...key, 'list', params],
    queryFn: ({ pageParam }) => fetcher({ ...params, page: pageParam, per_page: PAGE_SIZE } as P),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
  });

  const items = useMemo(() => query.data?.pages.flatMap((p) => p.data) ?? [], [query.data]);
  const total = query.data?.pages[0]?.total ?? 0;

  return { ...query, items, total };
}
