import PostLinkItem from 'components/PostLinkItem';
import Layout from 'components/Layout';
import OgpHeader from 'components/OgpHeader';

type categoryProps = {
  canonicalPath: string;
  posts: {
    title: string;
    dirname: string;
    slug: string;
    published: string;
    thumbnail?: string;
  }[];
};
const Year = (props: categoryProps) => {
  const { posts } = props;
  return (
    <Layout title="" canonicalPath={props.canonicalPath}>
      <OgpHeader path={props.canonicalPath} />
      {posts.map((post) => (
        <PostLinkItem
          key={post.slug}
          to={`/entry${post.dirname}${post.slug}`}
          thumbnail={post.thumbnail}
          title={post.title}
          published={post.published}
        />
      ))}
      <style jsx global>{`
        img[alt='thumb'] {
          object-fit: cover;
        }
      `}</style>
    </Layout>
  );
};
export default Year;
