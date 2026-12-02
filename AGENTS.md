<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Each product phase lives in its own folder under `src/features/<phase>/` (experience, explore, later admin, search, discovery, analytics) and exposes components the route composes. Why: phases ship independently and must not depend on each other.
- Feature CSS that needs geometry or keyframes lives beside the feature and is `@import`ed from `src/styles.css`; colors always come from the tokens there. Why: component-level CSS imports flash unstyled under SSR.
- `SmoothScrollProvider` (`src/components/smooth-scroll.tsx`) owns the single Lenis instance and the GSAP ticker hookup; features scroll through `useSmoothScroll()`. Why: two Lenis instances fight over the scroll position.
- Scroll-linked GSAP work goes inside `gsap.matchMedia()` or `gsap.context()` and reverts only what it created; never call `ScrollTrigger.getAll().forEach(kill)`. Why: that destroys other components' triggers.
- Hero layers are positioned from the CSS variables in `portal-hero.css` (`--bg-*`, `--ring-*`), measured on the 1672x941 background artwork. Why: the four layers stay aligned at every screen size.
- First-paint animations are CSS keyframes, not JS-set initial states. Why: server-rendered content must not flash or stay hidden if scripts are slow.
- Explore destinations are `Destination` records read only through `getDestinations()` in `src/features/explore/destinations.ts`, and a link is followed only if `resolveDestinationLink()` returns one. The home loader feeds the stored `marketplaces` rows through `toDestination()`; the built-in seed is only the fallback. Why: locked or unlinked destinations must never redirect, and the ring must survive a failed read.
- `src/features/explore/warp/warp-carousel.tsx` is the vendored Louis Studios WebGL renderer (`@ts-nocheck`); keep its geometry, shader and spin curve, and adapt it only through card fields and props. It is loaded with `React.lazy` once the stage nears the viewport. Why: the effect is the component's identity and must not cost the hero its first paint.
- Card artwork is normalised to 4:5 (896x1120 webp) before upload; the renderer cover-fits anything else. Why: every card on the ring has the same size.
- Public catalog reads go through `src/lib/catalog.functions.ts` (anonymous publishable client in `catalog.server.ts`, RLS shows only published products and visible universes); ranking and typo/synonym matching live in the SQL function `search_products`, never in the browser. Why: the showcase must only ever list registered, published products.
- A product link is followed only if `resolveProductLink()` (`src/features/search/intent.ts`) returns it, and it is returned untouched. Why: affiliate parameters must survive and nothing but https may redirect.
- Showcase filters live in the URL of `/explorar` (`src/features/search/search-params.ts`). Why: searches are shareable and survive going back.
- The admin panel (`src/features/admin/`, route `/admin` under `_authenticated/`) writes with the browser client; RLS with `has_role(auth.uid(), 'admin')` is the security boundary. Admins come from `admin_invites` claimed through `claim_admin_invite()`; never grant roles any other way. Why: no public admin sign-up and no client-trusted role.
- Uploaded images live in the private `product-media` bucket and are saved as `/api/media/<file>`; that route serves a file only while a published product or visible universe uses it, and the panel previews with signed URLs (`useMediaUrl`). Why: the workspace blocks public buckets and draft media must stay private.
