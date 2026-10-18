import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type {
  AcceptedResponse,
  AuthSession,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ResendVerificationRequest,
  ResetPasswordRequest,
  SessionInfo,
  SessionUser,
  SignInRequest,
  SignUpRequest,
  UpdateProfileRequest,
  VerifyEmailRequest,
} from '@stayledger/contracts';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api';

/** Authentication endpoints. All calls rely on the httpOnly session cookie. */
@Service()
export class AuthApi {
  private readonly http = inject(HttpClient);

  signUp(body: SignUpRequest): Promise<AcceptedResponse> {
    return firstValueFrom(this.http.post<AcceptedResponse>(apiUrl('/auth/sign-up'), body));
  }

  signIn(body: SignInRequest): Promise<AuthSession> {
    return firstValueFrom(this.http.post<AuthSession>(apiUrl('/auth/sign-in'), body));
  }

  signOut(): Promise<void> {
    return firstValueFrom(this.http.post<void>(apiUrl('/auth/sign-out'), {}));
  }

  session(): Promise<AuthSession> {
    return firstValueFrom(this.http.get<AuthSession>(apiUrl('/auth/session')));
  }

  verifyEmail(body: VerifyEmailRequest): Promise<AuthSession> {
    return firstValueFrom(this.http.post<AuthSession>(apiUrl('/auth/verify-email'), body));
  }

  resendVerification(body: ResendVerificationRequest): Promise<AcceptedResponse> {
    return firstValueFrom(
      this.http.post<AcceptedResponse>(apiUrl('/auth/resend-verification'), body),
    );
  }

  forgotPassword(body: ForgotPasswordRequest): Promise<AcceptedResponse> {
    return firstValueFrom(this.http.post<AcceptedResponse>(apiUrl('/auth/forgot-password'), body));
  }

  resetPassword(body: ResetPasswordRequest): Promise<void> {
    return firstValueFrom(this.http.post<void>(apiUrl('/auth/reset-password'), body));
  }
}

/** The signed-in user's own account. */
@Service()
export class AccountApi {
  private readonly http = inject(HttpClient);

  me(): Promise<SessionUser> {
    return firstValueFrom(this.http.get<SessionUser>(apiUrl('/me')));
  }

  updateProfile(body: UpdateProfileRequest): Promise<SessionUser> {
    return firstValueFrom(this.http.patch<SessionUser>(apiUrl('/me'), body));
  }

  changePassword(body: ChangePasswordRequest): Promise<void> {
    return firstValueFrom(this.http.post<void>(apiUrl('/me/password'), body));
  }

  sessions(): Promise<SessionInfo[]> {
    return firstValueFrom(this.http.get<SessionInfo[]>(apiUrl('/me/sessions')));
  }

  revokeSession(sessionId: string): Promise<void> {
    return firstValueFrom(
      this.http.delete<void>(apiUrl(`/me/sessions/${encodeURIComponent(sessionId)}`)),
    );
  }

  revokeOtherSessions(): Promise<void> {
    return firstValueFrom(this.http.post<void>(apiUrl('/me/sessions/revoke-others'), {}));
  }
}
