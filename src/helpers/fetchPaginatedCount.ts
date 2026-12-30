interface PaginatedCountResult {
  count: number;
  isCapped: boolean;
}

interface FetchPaginatedCountOptions<T> {
  fetchPage: (cursor: string | null) => Promise<{
    items: readonly T[];
    next: string | null;
  }>;
  maxPages: number;
}

export const fetchPaginatedCount = async <T>({
  fetchPage,
  maxPages
}: FetchPaginatedCountOptions<T>): Promise<PaginatedCountResult> => {
  let count = 0;
  let cursor: string | null = null;
  let pagesFetched = 0;

  while (pagesFetched < maxPages) {
    const page = await fetchPage(cursor);
    count += page.items.length;
    pagesFetched += 1;

    if (!page.next) {
      return {
        count,
        isCapped: false
      };
    }

    cursor = page.next;
  }

  return {
    count,
    isCapped: true
  };
};
