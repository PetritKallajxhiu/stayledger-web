import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type {
  AcceptInvitationRequest,
  CreateInvitationRequest,
  CreateOrganizationRequest,
  DemoDataResult,
  Invitation,
  InvitationPreview,
  Member,
  MembershipSummary,
  OnboardingStatus,
  Organization,
  UpdateMemberRequest,
  UpdateOrganizationRequest,
} from '@stayledger/contracts';
import { firstValueFrom } from 'rxjs';
import { apiUrl, orgUrl } from '../api/api';

@Service()
export class OrganizationsApi {
  private readonly http = inject(HttpClient);

  list(): Promise<MembershipSummary[]> {
    return firstValueFrom(this.http.get<MembershipSummary[]>(apiUrl('/orgs')));
  }

  create(body: CreateOrganizationRequest): Promise<Organization> {
    return firstValueFrom(this.http.post<Organization>(apiUrl('/orgs'), body));
  }

  get(orgId: string): Promise<Organization> {
    return firstValueFrom(this.http.get<Organization>(orgUrl(orgId)));
  }

  update(orgId: string, body: UpdateOrganizationRequest): Promise<Organization> {
    return firstValueFrom(this.http.patch<Organization>(orgUrl(orgId), body));
  }

  onboarding(orgId: string): Promise<OnboardingStatus> {
    return firstValueFrom(this.http.get<OnboardingStatus>(orgUrl(orgId, '/onboarding')));
  }

  loadDemoData(orgId: string): Promise<DemoDataResult> {
    return firstValueFrom(this.http.post<DemoDataResult>(orgUrl(orgId, '/demo-data'), {}));
  }

  removeDemoData(orgId: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(orgUrl(orgId, '/demo-data')));
  }
}

@Service()
export class MembersApi {
  private readonly http = inject(HttpClient);

  list(orgId: string): Promise<Member[]> {
    return firstValueFrom(this.http.get<Member[]>(orgUrl(orgId, '/members')));
  }

  update(orgId: string, memberId: string, body: UpdateMemberRequest): Promise<Member> {
    return firstValueFrom(
      this.http.patch<Member>(orgUrl(orgId, `/members/${encodeURIComponent(memberId)}`), body),
    );
  }

  /** Removes a member. Members may remove themselves to leave the workspace. */
  remove(orgId: string, memberId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(orgUrl(orgId, `/members/${encodeURIComponent(memberId)}`)),
    );
  }

  invitations(orgId: string): Promise<Invitation[]> {
    return firstValueFrom(this.http.get<Invitation[]>(orgUrl(orgId, '/invitations')));
  }

  invite(orgId: string, body: CreateInvitationRequest): Promise<Invitation> {
    return firstValueFrom(this.http.post<Invitation>(orgUrl(orgId, '/invitations'), body));
  }

  resendInvitation(orgId: string, invitationId: string): Promise<Invitation> {
    return firstValueFrom(
      this.http.post<Invitation>(
        orgUrl(orgId, `/invitations/${encodeURIComponent(invitationId)}/resend`),
        {},
      ),
    );
  }

  revokeInvitation(orgId: string, invitationId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(orgUrl(orgId, `/invitations/${encodeURIComponent(invitationId)}`)),
    );
  }

  /** Public: details shown on the invitation landing page. */
  previewInvitation(token: string): Promise<InvitationPreview> {
    return firstValueFrom(
      this.http.get<InvitationPreview>(apiUrl(`/invitations/${encodeURIComponent(token)}`)),
    );
  }

  acceptInvitation(body: AcceptInvitationRequest): Promise<MembershipSummary> {
    return firstValueFrom(this.http.post<MembershipSummary>(apiUrl('/invitations/accept'), body));
  }
}
