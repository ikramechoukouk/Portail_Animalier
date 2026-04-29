import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';

export const SHOP_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./shop/shop-list/shop-list.component')
        .then(m => m.ShopListComponent)
  },
  {
    path: 'product/:id',
    loadComponent: () =>
      import('./shop/product-detail/product-detail.component')
        .then(m => m.ProductDetailComponent)
  },
  {
    path: 'checkout',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shop/order-form/order-form.component')
        .then(m => m.OrderFormComponent)
  },
  {
    path: 'adoption',
    loadComponent: () =>
      import('./shop/adoption/adoption-list.component')
        .then(m => m.AdoptionListComponent)
  },
];

