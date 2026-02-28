import { Suspense } from 'react';
import { PublicPreviewClient } from '@/components/portfolio/PublicPreviewClient';

// This is a Server Component that receives searchParams from the Rewrite
import { headers } from 'next/headers';

export const dynamic = 'force-dynamic'; // Ensure we don't serve cached static empty page

export default async function PublicPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams; // Next.js 15+ searchParams is a Promise
  
  // Fallback to headers if params missing (Header set by middleware)
  let finalParams = { ...params };
  if (!finalParams.domain) {
      const headerList = await headers();
      const domainHeader = headerList.get('x-custom-domain');
      if (domainHeader) {
          finalParams.domain = domainHeader;
          console.log('[Server Page] Recovered domain from headers:', domainHeader);
      }
  }

  console.log('[Server Page] Received SearchParams:', finalParams);
  
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PublicPreviewClient initialParams={finalParams} />
    </Suspense>
  );
}
