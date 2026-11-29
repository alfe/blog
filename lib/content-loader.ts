import { createElement } from 'react';
import path from 'node:path';
import { remark } from 'remark';
import remarkHtml from 'remark-html';
import matter from 'gray-matter';
import { unified } from 'unified';
import rehypeReact, { type Options as ReactOptions } from 'rehype-react';
import rehypeParse from 'rehype-parse';
import * as prod from 'react/jsx-runtime';
import LinkCard from 'components/LinkCard';

const production = {
  Fragment: prod.Fragment,
  jsx: prod.jsx,
  jsxs: prod.jsxs,
  createElement: createElement,
};

const DIR = path.join(process.cwd(), 'content/posts');
const EXTENSION = '.md';

/**
 * Markdown のファイル一覧を取得する
 */
const listContentFiles = ({ fs }: { fs: any }) => {
  const result = diggingFiles(fs, '');
  return result;
};

const diggingFiles = (fs: any, dir: string): any[] => {
  let fileNames: any[] = [];

  const files = fs.readdirSync(`${DIR}/${dir}`, { withFileTypes: true });
  fileNames = [
    ...files
      .filter((file: any) => path.parse(file.name).ext === EXTENSION)
      .map((file: any) => `${dir}/${file.name}`),

    ...files
      .filter((file: any) => file.isDirectory())
      .map((childDir: any) => diggingFiles(fs, `${dir}/${childDir.name}`)),
  ];
  return fileNames.flat();
};

/**
 * Markdown のファイルの中身をパースして取得する
 */
const readContentFile = async ({
  fs,
  slug,
  dirname = '',
  filename,
}: {
  fs: any;
  slug?: string;
  dirname?: string;
  filename?: string;
}) => {
  if (slug === undefined) {
    slug = path.parse(filename ?? '').name;
    dirname = `${path.parse(filename ?? '').dir}/`;
    dirname = dirname === '//' ? '/' : dirname;
  }
  const raw = fs.readFileSync(path.join(DIR, `${dirname}${slug}${EXTENSION}`), 'utf8');
  const matterResult = matter(raw);
  const { Title, Category, IMAGE, Date: rawPublished } = matterResult.data;

  const parsedContent = await remark()
    .use(remarkHtml, { sanitize: false })
    .processSync(matterResult.content);
  const content = parsedContent.toString();

  const description = content
    .replace(/<[^>]+>/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 200);

  return {
    title: Title || null,
    category: Category || null,
    thumbnail: !IMAGE ? null : IMAGE,
    published: rawPublished.toISOString() || null,
    content,
    description,
    slug,
    dirname,
  };
};

/**
 * dev サーバーでは毎回読み直し、ビルド時には一度だけ実行する
 */
const memoize = <Args extends any[], T>(fn: (...args: Args) => T) => {
  let done = false;
  let value: T | undefined;
  return (...args: Args): T => {
    if (import.meta.env.DEV) return fn(...args);
    if (!done) {
      value = fn(...args);
      done = true;
    }
    return value as T;
  };
};

/**
 * Markdown のファイルの中身を全件パースして取得する
 *
 * Why: ビルド中に 記事ページが記事ごとに呼び出すため、
 * メモ化しないと N×N の Markdown パースが走る。
 */
const readContentFiles = memoize(async ({ fs }: { fs: any }) => {
  const promises = listContentFiles({ fs }).map((filename: string) =>
    readContentFile({ fs, filename }),
  );
  const contents = await Promise.all(promises);
  return contents.toSorted(sortWithProp('published', true));
});

/**
 * Markdown のファイルから front-matter のみ抽出する
 *
 * Why: 一覧ページ（archive / byYear / category / index）は本文 HTML を必要とせず、
 * remark で Markdown→HTML する 1 件あたり数百 ms のコストを丸ごと省ける。
 */
const readContentMeta = ({ fs, filename }: { fs: any; filename: string }) => {
  const slug = path.parse(filename).name;
  let dirname = `${path.parse(filename).dir}/`;
  dirname = dirname === '//' ? '/' : dirname;
  const raw = fs.readFileSync(path.join(DIR, `${dirname}${slug}${EXTENSION}`), 'utf8');
  const matterResult = matter(raw);
  const { Title, Category, IMAGE, Date: rawPublished } = matterResult.data;
  return {
    title: Title || null,
    category: Category || null,
    thumbnail: !IMAGE ? null : IMAGE,
    published: rawPublished.toISOString() || null,
    slug,
    dirname,
  };
};

const readContentMetas = memoize(({ fs }: { fs: any }) =>
  listContentFiles({ fs })
    .map((filename: string) => readContentMeta({ fs, filename }))
    .sort(sortWithProp('published', true)),
);

/**
 * Markdown の投稿をソートするためのヘルパー
 */
const sortWithProp = (name: string, reversed: boolean) => (a: any, b: any) => {
  if (reversed) {
    return a[name] < b[name] ? 1 : -1;
  } else {
    return a[name] < b[name] ? -1 : 1;
  }
};

const replaceComponentInHtml = (propsValues: { a: { [key: string]: any } }) => {
  const rehypeReactOption: ReactOptions = {
    ...production,
    components: {
      a: ((props: any) => LinkCard({ ...props, ...propsValues.a })) as any,
    },
  } as any;
  return unified().use(rehypeParse, { fragment: true }).use(rehypeReact, rehypeReactOption);
};
export {
  listContentFiles,
  readContentFile,
  readContentFiles,
  readContentMetas,
  replaceComponentInHtml,
};
