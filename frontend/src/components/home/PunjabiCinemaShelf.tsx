import React from 'react';
import { PosterShelf } from '@/components/PosterShelf';
import { PUNJABI_CINEMA } from '@/data/punjabiCinema';
import { useEditorsPicks } from '@/hooks/useEditorsPicks';
import { useOpenTitle } from '@/hooks/useOpenTitle';

export function PunjabiCinemaShelf() {
  const discovery = useEditorsPicks(PUNJABI_CINEMA);
  const openTitle = useOpenTitle();

  return (
    <PosterShelf
      title="Punjabi Cinema"
      subtitle="Stories, stars and films from Punjabi cinema."
      size="lg"
      status={discovery.status}
      items={discovery.items}
      errorMessage={discovery.error?.message}
      onOpen={openTitle}
      onRetry={discovery.retry}
    />
  );
}
