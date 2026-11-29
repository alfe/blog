import {
  createElement,
  type ComponentType,
  type ReactNode,
} from 'react';
import { renderPage } from './render';

/**
 * .astro の frontmatter では JSX を使えないため、コンポーネントと props から
 * 要素を組み立ててサーバー側の HTML と head 用のマークアップを返す。
 */
export function renderComponent<P extends object>(
  Component: ComponentType<P>,
  props: P,
) {
  return renderPage(
    createElement(Component as (props: object) => ReactNode, props),
  );
}
