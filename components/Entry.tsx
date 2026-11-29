import type { ReactNode } from 'react';

import Layout from 'components/Layout';
import Ogp from 'components/Ogp';
import PostFooter from 'components/PostFooter';
import ArticleHeadInfos from 'components/ArticleHeadInfos';
import ArticleContentStyles from 'components/ArticleContentStyles';
import { replaceComponentInHtml } from 'lib/content-loader';
import type { OgpData } from 'lib/getOgpData';
import type { AmznData } from 'lib/getAmazonLinkInfos';

type PostProps = {
  title: string;
  slug: string;
  dirname: string;
  description: string;
  thumbnail?: string;
  published: string;
  category: string[];
  content: any;
  prevPage?: {
    dirname: string;
    slug: string;
    title: string;
  };
  nextPage?: {
    dirname: string;
    slug: string;
    title: string;
  };
  ogpDatas?: OgpData[];
  amznData?: AmznData[];
};
const Entry = (params: PostProps) => {
  const entryPath = `/entry${params.dirname === '//' ? '/' : params.dirname}${params.slug}`;

  return (
    <Layout title={params.title} canonicalPath={entryPath}>
      <Ogp
        path={entryPath}
        title={params.title}
        description={params.description}
        published={params.published}
        thumbnail={params.thumbnail}
      />

      <ArticleHeadInfos published={params.published} category={params.category} />
      <ArticleContentStyles>
        {
          replaceComponentInHtml({
            a: { ogpDatas: params.ogpDatas, amznData: params.amznData },
          }).processSync(params.content).result as ReactNode
        }
      </ArticleContentStyles>
      <PostFooter prevPage={params.prevPage} nextPage={params.nextPage} />
    </Layout>
  );
};
export default Entry;
