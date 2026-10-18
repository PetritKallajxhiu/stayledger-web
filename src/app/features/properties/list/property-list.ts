import {
  Component,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  resource,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DEFAULT_PAGE_SIZE, type PropertyStatus } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { toApiError } from '../../../core/api/api';
import { PropertiesApi } from '../../../core/data/properties-api';
import { OrgContext } from '../../../core/org/org-context';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { EmptyState } from '../../../ui/empty-state';
import { Field } from '../../../ui/field';
import { TextInput } from '../../../ui/form-controls';
import { PageHeader } from '../../../ui/page-header';
import { Pagination } from '../../../ui/pagination';
import { Skeleton } from '../../../ui/skeleton';
import { PropertyTable } from './property-table';

const SEARCH_DEBOUNCE_MS = 300;

/** Properties list: search, active/archived, pages; all in the URL so views are linkable. */
@Component({
  selector: 'app-property-list',
  imports: [
    Button,
    Callout,
    Card,
    EmptyState,
    Field,
    NgIcon,
    PageHeader,
    Pagination,
    PropertyTable,
    ReactiveFormsModule,
    RouterLink,
    Skeleton,
    TextInput,
  ],
  templateUrl: './property-list.html',
})
export class PropertyList {
  private readonly api = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Query params, bound by the router. */
  readonly search = input<string>();
  readonly status = input<string>();
  readonly page = input(1, { transform: (value: unknown) => numberAttribute(value, 1) });

  protected readonly orgId = this.org.orgId;
  protected readonly canWrite = computed(() => this.org.can('properties:write'));
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly skeletonRows = [1, 2, 3, 4, 5];

  protected readonly query = computed(() => {
    const status: PropertyStatus = this.status() === 'archived' ? 'archived' : 'active';
    return {
      search: this.search()?.trim() ?? '',
      status,
      page: Math.max(1, Math.trunc(this.page())),
    };
  });

  protected readonly properties = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId, ...this.query() } : undefined;
    },
    loader: ({ params }) =>
      this.api.list(params.orgId, {
        search: params.search || undefined,
        status: params.status,
        page: params.page,
        pageSize: DEFAULT_PAGE_SIZE,
        sort: 'name',
      }),
  });
  protected readonly result = computed(() =>
    this.properties.hasValue() ? this.properties.value() : undefined,
  );
  protected readonly errorMessage = computed(() => {
    const error = this.properties.error();
    return error ? toApiError(error).message : null;
  });
  protected readonly filtered = computed(() => !!this.query().search);

  /** The search this page last put in the URL, so typing is never overwritten by its echo. */
  private pushedSearch: string | null = null;

  constructor() {
    // Keep the box in step with URL changes from elsewhere (back/forward, links).
    effect(() => {
      const search = this.query().search;
      if (search === this.pushedSearch) return;
      if (this.searchControl.value.trim() !== search)
        this.searchControl.setValue(search, { emitEvent: false });
    });
    this.searchControl.valueChanges
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => {
        if (search === this.query().search) return;
        this.pushedSearch = search;
        this.navigate({ search: search || null, page: null }, true);
      });
  }

  protected setStatus(status: PropertyStatus): void {
    this.navigate({ status: status === 'archived' ? 'archived' : null, page: null });
  }

  protected goToPage(page: number): void {
    this.navigate({ page: page > 1 ? page : null });
  }

  protected clearSearch(): void {
    this.pushedSearch = '';
    this.searchControl.setValue('', { emitEvent: false });
    this.navigate({ search: null, page: null });
  }

  private navigate(queryParams: Record<string, string | number | null>, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }
}
