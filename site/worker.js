// The only code that runs on Cloudflare. Everything is a static file, except one thing: a link made for a company
// (shikher.me/?for=razorpay) should show that company's name in its link preview. Chat apps read the preview from the
// page's <meta> tags without running any script, so the tags have to be right in the HTML itself. This swaps them for
// slugs listed in og/for/index.json (made by blender/tools/og_for.cjs from VISITORS) and leaves every other request alone.
const PAGES = new Set(['/', '/index.html']);

export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request);
    const url = new URL(request.url), slug = (url.searchParams.get('for') || '').trim().toLowerCase();
    if (!slug || !PAGES.has(url.pathname) || !/^[a-z0-9-]{1,40}$/.test(slug) || !(res.headers.get('content-type') || '').includes('text/html')) return res;
    const list = await env.ASSETS.fetch(new URL('/og/for/index.json', url)).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
    const name = Object.hasOwn(list, slug) ? list[slug] : null;
    if (!name) return res;
    const image = `${url.origin}/og/for/${slug}.jpg`, title = `${name}, come up to the roof.`, page = `${url.origin}/?for=${slug}`;
    const set = value => ({element: e => e.setAttribute('content', value)});
    const out = new HTMLRewriter()
      .on('meta[property="og:image"]', set(image))
      .on('meta[name="twitter:image"]', set(image))
      .on('meta[property="og:title"]', set(title))
      .on('meta[property="og:url"]', set(page))
      .transform(res);
    const headers = new Headers(out.headers); headers.set('Cache-Control', 'public, max-age=0, must-revalidate'); headers.append('Vary', 'Accept-Encoding');
    return new Response(out.body, {status: out.status, headers});
  },
};
