import type { Routes } from '@angular/router';
import { ReservationDetailPage } from './reservation-detail-page';
import { ReservationsListPage } from './reservations-list-page';

export const RESERVATIONS_ROUTES: Routes = [
  { path: '', title: 'Reservations', component: ReservationsListPage },
  { path: ':reservationId', title: 'Reservation', component: ReservationDetailPage },
];
