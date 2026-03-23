import { Routes } from '@angular/router';
import { clientGuard } from './core/guards/client.guard';
import { ClientDashboardComponent } from './account/client-dashboard/client-dashboard.component';

export const ACCOUNT_ROUTES: Routes = [
    {
        path: '',
        canActivate: [clientGuard],
        component: ClientDashboardComponent
    },
    {
        path: 'profile',
        canActivate: [clientGuard],
        component: ClientDashboardComponent
    },
    {
        path: 'orders',
        canActivate: [clientGuard],
        component: ClientDashboardComponent
    },
    {
        path: 'bookings',
        canActivate: [clientGuard],
        component: ClientDashboardComponent
    }
];
