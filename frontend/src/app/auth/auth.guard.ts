import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';

function isTokenValid(platformId: object): boolean {
  if (!isPlatformBrowser(platformId)) return false;
  const token = localStorage.getItem('access_token');
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

export const authGuard: CanActivateFn = (_route, state) => {
  const router     = inject(Router);
  const platformId = inject(PLATFORM_ID);

  if (isTokenValid(platformId)) return true;

  // Clear stale tokens (browser only)
  if (isPlatformBrowser(platformId)) {
    localStorage.removeItem('access_token');
    localStorage.removeItem('access');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }

  router.navigate(['/login'], {
    queryParams: {
      next: state.url,
      msg: 'Connectez-vous pour pouvoir passer cette commande'
    }
  });
  return false;
};
