import Link from './Link';
import Layout from 'components/Layout';
import OgpHeader from 'components/OgpHeader';
import PostLinkItem from 'components/PostLinkItem';

type HomeProps = {
  posts: {
    title: string;
    dirname: string;
    slug: string;
    published: string;
    thumbnail?: string;
  }[];
  hasArchive: boolean;
};
const Home = (props: HomeProps) => {
  const { posts, hasArchive } = props;

  return (
    <Layout title="" canonicalPath="/">
      <OgpHeader path="/" />
      {posts.map((post) => (
        <PostLinkItem
          key={post.slug}
          to={`/entry${post.dirname}${post.slug}`}
          thumbnail={post.thumbnail}
          title={post.title}
          published={post.published}
        />
      ))}

      {hasArchive ? (
        <div className="home-archive">
          <Link href="/archive/2">さらに昔の記事</Link>
        </div>
      ) : (
        ``
      )}

      <style jsx>{`
        .home-archive {
          margin: 3em;
          display: flex;
          flex-direction: row;
          justify-content: center;
        }
      `}</style>
    </Layout>
  );
};
export default Home;
