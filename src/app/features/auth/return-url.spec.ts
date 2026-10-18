import { DEFAULT_RETURN_URL, safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps paths inside the app, including query strings and fragments', () => {
    expect(safeReturnUrl('/app/abc/calendar?days=30#today')).toBe(
      '/app/abc/calendar?days=30#today',
    );
    expect(safeReturnUrl('/invite/token123')).toBe('/invite/token123');
  });

  it('falls back to /app when there is nothing to return to', () => {
    expect(DEFAULT_RETURN_URL).toBe('/app');
    expect(safeReturnUrl(undefined)).toBe('/app');
    expect(safeReturnUrl(null)).toBe('/app');
    expect(safeReturnUrl('')).toBe('/app');
  });

  it('rejects absolute and relative URLs that could leave the site', () => {
    expect(safeReturnUrl('https://evil.example/app')).toBe('/app');
    expect(safeReturnUrl('javascript:alert(1)')).toBe('/app');
    expect(safeReturnUrl('app/dashboard')).toBe('/app');
  });

  it('rejects protocol-relative URLs, also when written with a backslash', () => {
    expect(safeReturnUrl('//evil.example')).toBe('/app');
    expect(safeReturnUrl('/\\evil.example')).toBe('/app');
  });

  it('rejects control characters that browsers strip while parsing', () => {
    expect(safeReturnUrl('/\t/evil.example')).toBe('/app');
    expect(safeReturnUrl('/app\n')).toBe('/app');
  });
});
