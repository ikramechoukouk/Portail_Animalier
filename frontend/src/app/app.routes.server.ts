import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '**', // Cela couvrira /login et /register
    renderMode: RenderMode.Prerender
  }
];