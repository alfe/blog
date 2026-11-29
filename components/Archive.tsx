import Layout from 'components/Layout';
import PostLinkItem from 'components/PostLinkItem';
import Pager from 'components/Pager';
import OgpHeader from 'components/OgpHeader';

type Post = {
  title?: string;
  dirname?: string;
  slug?: string;
  published?: string;
  thumbnail?: string;
};
type ArchiveProps = {
  posts: Post[];
  page: number;
  total: number;
  perPage: number;
  canonicalPath: string;
};
const Archive = (props: ArchiveProps) => {
  const { posts, page, total, perPage } = props;
  return (
    <Layout title="アーカイブ" canonicalPath={props.canonicalPath}>
      <OgpHeader path={props.canonicalPath} />
      {posts.map((post) => (
        <PostLinkItem
          key={post.slug}
          to={`/entry${post.dirname}${post.slug}`}
          thumbnail={post.thumbnail}
          title={post.title ?? ''}
          published={post.published ?? ''}
        />
      ))}

      <Pager
        page={page}
        total={total}
        perPage={perPage}
        pageUrl={(pageNumber: number) => `/archive/${pageNumber}`}
      />
      <style jsx global>{`
        img[alt='thumb'] {
          object-fit: cover;
        }
      `}</style>
    </Layout>
  );
};
export default Archive;
