import { createFeed } from 'lib/feed';

export async function GET() {
  const feed = await createFeed();
  return new Response(feed.json1(), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
