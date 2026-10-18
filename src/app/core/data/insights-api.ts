import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type {
  ActivityEvent,
  ActivityListQuery,
  Alert,
  AlertListQuery,
  ComplianceOverview,
  ComplianceStatus,
  DashboardSummary,
  Paginated,
  UpdatePropertyComplianceRequest,
} from '@stayledger/contracts';
import { firstValueFrom } from 'rxjs';
import { orgUrl, toParams } from '../api/api';

@Service()
export class ComplianceApi {
  private readonly http = inject(HttpClient);

  overview(orgId: string, year?: number): Promise<ComplianceOverview> {
    return firstValueFrom(
      this.http.get<ComplianceOverview>(orgUrl(orgId, '/compliance'), {
        params: toParams({ year }),
      }),
    );
  }

  property(orgId: string, propertyId: string, year?: number): Promise<ComplianceStatus> {
    return firstValueFrom(
      this.http.get<ComplianceStatus>(
        orgUrl(orgId, `/properties/${encodeURIComponent(propertyId)}/compliance`),
        {
          params: toParams({ year }),
        },
      ),
    );
  }

  updateProperty(
    orgId: string,
    propertyId: string,
    body: UpdatePropertyComplianceRequest,
  ): Promise<ComplianceStatus> {
    return firstValueFrom(
      this.http.put<ComplianceStatus>(
        orgUrl(orgId, `/properties/${encodeURIComponent(propertyId)}/compliance`),
        body,
      ),
    );
  }
}

@Service()
export class AlertsApi {
  private readonly http = inject(HttpClient);

  list(orgId: string, query: AlertListQuery = {}): Promise<Paginated<Alert>> {
    return firstValueFrom(
      this.http.get<Paginated<Alert>>(orgUrl(orgId, '/alerts'), { params: toParams(query) }),
    );
  }

  acknowledge(orgId: string, alertId: string): Promise<Alert> {
    return firstValueFrom(
      this.http.post<Alert>(
        orgUrl(orgId, `/alerts/${encodeURIComponent(alertId)}/acknowledge`),
        {},
      ),
    );
  }

  activity(orgId: string, query: ActivityListQuery = {}): Promise<Paginated<ActivityEvent>> {
    return firstValueFrom(
      this.http.get<Paginated<ActivityEvent>>(orgUrl(orgId, '/activity'), {
        params: toParams(query),
      }),
    );
  }
}

@Service()
export class DashboardApi {
  private readonly http = inject(HttpClient);

  summary(orgId: string): Promise<DashboardSummary> {
    return firstValueFrom(this.http.get<DashboardSummary>(orgUrl(orgId, '/dashboard')));
  }
}
