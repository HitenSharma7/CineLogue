import React from 'react';
import { PosterShelf } from '@/components/PosterShelf';
import { useHomeDiscovery } from '@/hooks/useHomeDiscovery';
import { useOpenTitle } from '@/hooks/useOpenTitle';

export type HomeLanguage = {
  code: string;
  label: string;
  subtitle: string;
};

export function HomeLanguageShelf({ language }: { language: HomeLanguage }) {
  const discovery = useHomeDiscovery('popular', 'movie', 20, undefined, language.code);
  const openTitle = useOpenTitle();

  return (
    <PosterShelf
      title={`${language.label} Cinema`}
      subtitle={language.subtitle}
      size="lg"
      status={discovery.status}
      items={discovery.items}
      errorMessage={discovery.error?.message}
      onOpen={openTitle}
      onRetry={discovery.retry}
    />
  );
}
