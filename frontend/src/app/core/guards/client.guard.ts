import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';
export const clientGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const user = auth.user();

  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  const role = user?.role?.toLowerCase();

  if (role === 'client') {
    return true;
  }

  if (role === 'vendeur') {
    return router.createUrlTree(['/admin']);
  }

  return router.createUrlTree(['/']);
};