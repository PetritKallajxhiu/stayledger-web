import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type {
  ChannelConnection,
  ChannelConnectionListQuery,
  CreateChannelConnectionRequest,
  CreateExportFeedRequest,
  ExportFeed,
  ExportFeedListQuery,
  Paginated,
  SyncRun,
  SyncRunListQuery,
  TestFeedRequest,
  TestFeedResult,
  UpdateChannelConnectionRequest,
  UpdateExportFeedRequest,
} from '@stayledger/contracts';
import { firstValueFrom } from 'rxjs';
import { orgUrl, toParams } from '../api/api';

/** Calendar connections (iCal imports) and their sync history. */
@Service()
export class ConnectionsApi {
  private readonly http = inject(HttpClient);

  list(orgId: string, query: ChannelConnectionListQuery = {}): Promise<ChannelConnection[]> {
    return firstValueFrom(
      this.http.get<ChannelConnection[]>(orgUrl(orgId, '/connections'), {
        params: toParams(query),
      }),
    );
  }

  get(orgId: string, connectionId: string): Promise<ChannelConnection> {
    return firstValueFrom(
      this.http.get<ChannelConnection>(
        orgUrl(orgId, `/connections/${encodeURIComponent(connectionId)}`),
      ),
    );
  }

  /** Creates the connection; the first sync starts immediately in the background. */
  create(orgId: string, body: CreateChannelConnectionRequest): Promise<ChannelConnection> {
    return firstValueFrom(this.http.post<ChannelConnection>(orgUrl(orgId, '/connections'), body));
  }

  /** Fetches and parses a feed without saving anything. */
  test(orgId: string, body: TestFeedRequest): Promise<TestFeedResult> {
    return firstValueFrom(this.http.post<TestFeedResult>(orgUrl(orgId, '/connections/test'), body));
  }

  update(
    orgId: string,
    connectionId: string,
    body: UpdateChannelConnectionRequest,
  ): Promise<ChannelConnection> {
    return firstValueFrom(
      this.http.patch<ChannelConnection>(
        orgUrl(orgId, `/connections/${encodeURIComponent(connectionId)}`),
        body,
      ),
    );
  }

  /** Disconnects the feed and removes its current and future imported entries. */
  remove(orgId: string, connectionId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(orgUrl(orgId, `/connections/${encodeURIComponent(connectionId)}`)),
    );
  }

  /** Runs a sync now and returns its result. Rate-limited per connection. */
  syncNow(orgId: string, connectionId: string): Promise<SyncRun> {
    return firstValueFrom(
      this.http.post<SyncRun>(
        orgUrl(orgId, `/connections/${encodeURIComponent(connectionId)}/sync`),
        {},
      ),
    );
  }

  syncRuns(orgId: string, query: SyncRunListQuery = {}): Promise<Paginated<SyncRun>> {
    return firstValueFrom(
      this.http.get<Paginated<SyncRun>>(orgUrl(orgId, '/sync-runs'), { params: toParams(query) }),
    );
  }
}

/** Calendars we publish for platforms to import. */
@Service()
export class ExportFeedsApi {
  private readonly http = inject(HttpClient);

  list(orgId: string, query: ExportFeedListQuery = {}): Promise<ExportFeed[]> {
    return firstValueFrom(
      this.http.get<ExportFeed[]>(orgUrl(orgId, '/export-feeds'), { params: toParams(query) }),
    );
  }

  create(orgId: string, body: CreateExportFeedRequest): Promise<ExportFeed> {
    return firstValueFrom(this.http.post<ExportFeed>(orgUrl(orgId, '/export-feeds'), body));
  }

  update(orgId: string, feedId: string, body: UpdateExportFeedRequest): Promise<ExportFeed> {
    return firstValueFrom(
      this.http.patch<ExportFeed>(
        orgUrl(orgId, `/export-feeds/${encodeURIComponent(feedId)}`),
        body,
      ),
    );
  }

  /** Issues a new secret URL; the old one stops working immediately. */
  regenerate(orgId: string, feedId: string): Promise<ExportFeed> {
    return firstValueFrom(
      this.http.post<ExportFeed>(
        orgUrl(orgId, `/export-feeds/${encodeURIComponent(feedId)}/regenerate`),
        {},
      ),
    );
  }

  remove(orgId: string, feedId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(orgUrl(orgId, `/export-feeds/${encodeURIComponent(feedId)}`)),
    );
  }
}
