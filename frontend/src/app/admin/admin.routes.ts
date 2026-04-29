import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';
import { AdminProductsComponent } from './products/admin-products.component';
import { AdminCategoriesComponent } from './categories/admin-categories.component';
import { AdminAnimalTypesComponent } from './animal-types/admin-animal-types.component';
import { AdminOrdersComponent } from './orders/admin-orders.component';
import { AdminAdoptionsComponent } from './adoptions/admin-adoptions.component';
import { AdminDashboardComponent } from './admin-layout/admin-dashboard.component';
import { AdminPromotionsComponent } from './promotions/admin-promotions.component';
import { AdminClientsComponent } from './clients/admin-clients.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'products', component: AdminProductsComponent },
      { path: 'categories', component: AdminCategoriesComponent },
      { path: 'animal-types', component: AdminAnimalTypesComponent },
      { path: 'orders', component: AdminOrdersComponent },
      { path: 'adoptions', component: AdminAdoptionsComponent },
      { path: 'promotions', component: AdminPromotionsComponent },
      { path: 'clients',    component: AdminClientsComponent },
      { path: 'statistiques', component: AdminDashboardComponent },
    ]
  }
];
