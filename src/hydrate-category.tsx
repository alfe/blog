import { hydrateRoot } from 'react-dom/client';
import type { ComponentProps } from 'react';
import CategoryPage from '../components/CategoryPage';

export function hydrateCategory(
  root: HTMLElement,
  props: ComponentProps<typeof CategoryPage>,
) {
  hydrateRoot(root, <CategoryPage {...props} />);
}
