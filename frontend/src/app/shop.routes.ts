import { Routes } from '@angular/router';

export const SHOP_ROUTES: Routes = [
    {
        path: '',
        redirectTo: '',
        pathMatch: 'full'
    },
    {
        path: 'category/:slug',
        redirectTo: '',
        pathMatch: 'full'
    },
    {
        path: 'product/:id',
        redirectTo: '',
        pathMatch: 'full'
    },
    {
        path: 'cart',
        redirectTo: '',
        pathMatch: 'full'
    },
    {
        path: 'checkout',
        redirectTo: '',
        pathMatch: 'full'
    }
];
