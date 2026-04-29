import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Routes protégées → rendu client uniquement (localStorage accessible)
  { path: 'admin',          renderMode: RenderMode.Client },
  { path: 'admin/**',       renderMode: RenderMode.Client },
  { path: 'account',        renderMode: RenderMode.Client },
  { path: 'account/**',     renderMode: RenderMode.Client },
  { path: 'shop/checkout',  renderMode: RenderMode.Client },
  { path: 'success',        renderMode: RenderMode.Client },

  // Route avec paramètre → rendu serveur (pas de prerender)
  { path: 'shop/product/:id', renderMode: RenderMode.Server },

  // Tout le reste → prerendering statique
  { path: '**', renderMode: RenderMode.Prerender }
];
