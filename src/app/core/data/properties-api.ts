import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type {
  CreatePropertyRequest,
  Paginated,
  Property,
  PropertyListQuery,
  UpdatePropertyRequest,
} from '@stayledger/contracts';
import { firstValueFrom } from 'rxjs';
import { orgUrl, toParams } from '../api/api';

@Service()
export class PropertiesApi {
  private readonly http = inject(HttpClient);

  list(orgId: string, query: PropertyListQuery = {}): Promise<Paginated<Property>> {
    return firstValueFrom(
      this.http.get<Paginated<Property>>(orgUrl(orgId, '/properties'), { params: toParams(query) }),
    );
  }

  get(orgId: string, propertyId: string): Promise<Property> {
    return firstValueFrom(
      this.http.get<Property>(orgUrl(orgId, `/properties/${encodeURIComponent(propertyId)}`)),
    );
  }

  create(orgId: string, body: CreatePropertyRequest): Promise<Property> {
    return firstValueFrom(this.http.post<Property>(orgUrl(orgId, '/properties'), body));
  }

  update(orgId: string, propertyId: string, body: UpdatePropertyRequest): Promise<Property> {
    return firstValueFrom(
      this.http.patch<Property>(
        orgUrl(orgId, `/properties/${encodeURIComponent(propertyId)}`),
        body,
      ),
    );
  }

  archive(orgId: string, propertyId: string): Promise<Property> {
    return firstValueFrom(
      this.http.post<Property>(
        orgUrl(orgId, `/properties/${encodeURIComponent(propertyId)}/archive`),
        {},
      ),
    );
  }

  restore(orgId: string, propertyId: string): Promise<Property> {
    return firstValueFrom(
      this.http.post<Property>(
        orgUrl(orgId, `/properties/${encodeURIComponent(propertyId)}/restore`),
        {},
      ),
    );
  }
}
