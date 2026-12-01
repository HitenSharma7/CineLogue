
import React from 'react';
import { PosterShelf } from '@/components/PosterShelf';
import type { ShelfItem, ShelfStatus } from '@/components/PosterShelf';

type Props = {
  items: ShelfItem[];
  status: ShelfStatus;
  errorMessage?: string;
  onOpen: (title: ShelfItem) => void;
  onRetry?: () => void;
};

export function HindiHitsShelf({
  items,
  status,
  errorMessage,
  onOpen,
  onRetry,
}: Props) {
  return (
    <PosterShelf
      title="Hindi Hits"
      subtitle="Stories from home, worth watching."
      size="lg"
      status={status}
      items={items}
      errorMessage={errorMessage}
      onOpen={onOpen}
      onRetry={onRetry}
    />
  );
}
