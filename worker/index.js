/*
  Cloudflare Workers 入口：直接返回 dist 静态资源。
  仅为 Service Worker 与 PWA Manifest 追加 no-cache，保证更新能及时生效。
*/
export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const { pathname } = new URL(request.url);

    if (pathname === '/sw.js' || pathname === '/manifest.json') {
      const headers = new Headers(response.headers);
      headers.set('Cache-Control', 'no-cache');
      headers.set('X-Content-Type-Options', 'nosniff');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers
      });
    }

    return response;
  }
};
