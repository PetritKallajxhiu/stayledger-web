import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type {
  CalendarQuery,
  CalendarResponse,
  Conflict,
  ConflictListQuery,
  CreateReservationRequest,
  Paginated,
  Reservation,
  ReservationListQuery,
  UpdateReservationRequest,
} from '@stayledger/contracts';
import { firstValueFrom } from 'rxjs';
import { orgUrl, toParams } from '../api/api';

@Service()
export class ReservationsApi {
  private readonly http = inject(HttpClient);

  list(orgId: string, query: ReservationListQuery = {}): Promise<Paginated<Reservation>> {
    return firstValueFrom(
      this.http.get<Paginated<Reservation>>(orgUrl(orgId, '/reservations'), {
        params: toParams(query),
      }),
    );
  }

  get(orgId: string, reservationId: string): Promise<Reservation> {
    return firstValueFrom(
      this.http.get<Reservation>(
        orgUrl(orgId, `/reservations/${encodeURIComponent(reservationId)}`),
      ),
    );
  }

  create(orgId: string, body: CreateReservationRequest): Promise<Reservation> {
    return firstValueFrom(this.http.post<Reservation>(orgUrl(orgId, '/reservations'), body));
  }

  update(
    orgId: string,
    reservationId: string,
    body: UpdateReservationRequest,
  ): Promise<Reservation> {
    return firstValueFrom(
      this.http.patch<Reservation>(
        orgUrl(orgId, `/reservations/${encodeURIComponent(reservationId)}`),
        body,
      ),
    );
  }

  /** Manual entries only. */
  cancel(orgId: string, reservationId: string): Promise<Reservation> {
    return firstValueFrom(
      this.http.post<Reservation>(
        orgUrl(orgId, `/reservations/${encodeURIComponent(reservationId)}/cancel`),
        {},
      ),
    );
  }

  /** Manual entries only; for entries created by mistake. */
  remove(orgId: string, reservationId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(orgUrl(orgId, `/reservations/${encodeURIComponent(reservationId)}`)),
    );
  }

  calendar(orgId: string, query: CalendarQuery): Promise<CalendarResponse> {
    return firstValueFrom(
      this.http.get<CalendarResponse>(orgUrl(orgId, '/calendar'), { params: toParams(query) }),
    );
  }

  conflicts(orgId: string, query: ConflictListQuery = {}): Promise<Paginated<Conflict>> {
    return firstValueFrom(
      this.http.get<Paginated<Conflict>>(orgUrl(orgId, '/conflicts'), { params: toParams(query) }),
    );
  }

  dismissConflict(orgId: string, conflictId: string): Promise<Conflict> {
    return firstValueFrom(
      this.http.post<Conflict>(
        orgUrl(orgId, `/conflicts/${encodeURIComponent(conflictId)}/dismiss`),
        {},
      ),
    );
  }
}
