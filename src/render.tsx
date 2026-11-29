import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { createStyleRegistry, StyleRegistry } from 'styled-jsx';
import type { ReactElement, ReactNode } from 'react';
import { HeadContext } from '../components/Head';

export function renderPage(page: ReactElement) {
  const registry = createStyleRegistry();
  const head: ReactNode[] = [];
  const body = renderToString(
    <StyleRegistry registry={registry}>
      {/* oxlint-disable-next-line react/jsx-no-constructed-context-values -- Each server render owns its head. */}
      <HeadContext.Provider value={head}>{page}</HeadContext.Provider>
    </StyleRegistry>,
  );
  return {
    body,
    head: renderToStaticMarkup(
      <>
        {head}
        {registry.styles()}
      </>,
    ),
  };
}
