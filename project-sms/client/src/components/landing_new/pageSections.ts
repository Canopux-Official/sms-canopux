interface PageContent {
  results?: unknown[];
  courses?: unknown[];
  faculty?: unknown[];
  faqs?: unknown[];
  gallery?: unknown[];
}

export const pageSections = (data?: PageContent | null): string[] =>
  [
    '#hero',
    data?.results?.length && '#results',
    data?.courses?.length && '#courses',
    data?.faculty?.length && '#faculty',
    data?.faqs?.length && '#faq',
    data?.gallery?.length && '#gallery',
    '#footer',
  ].filter((id): id is string => Boolean(id));
