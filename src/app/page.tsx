import { Suspense } from 'react';
import { connection } from 'next/server';
import HomeClient from '@/components/home/HomeClient';
import { getHomeCatalog } from '@/lib/catalog';
import { selectHomeCollections } from '@/lib/home-collections';

async function HomeContent() {
  await connection();
  const { products } = await getHomeCatalog();
  const { collection, secondary, previewOnly, secondaryPreview } = selectHomeCollections(products);
  return (
    <HomeClient
      collection={collection}
      secondary={secondary}
      previewOnly={previewOnly}
      secondaryPreview={secondaryPreview}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="studio-loading" role="status">A little elegance is on its way…</div>}>
      <HomeContent />
    </Suspense>
  );
}
