import { TestBed } from '@angular/core/testing';
import { meterTone, ProgressMeter } from './progress-meter';

describe('meterTone', () => {
  it('is ok below the warning share, warning from it, danger at the limit', () => {
    expect(meterTone(60, 90)).toBe('ok');
    expect(meterTone(68, 90)).toBe('warning');
    expect(meterTone(90, 90)).toBe('danger');
    expect(meterTone(95, 90)).toBe('danger');
    expect(meterTone(20, 30, 0.5)).toBe('warning');
    expect(meterTone(5, 0)).toBe('ok');
  });
});

describe('ProgressMeter', () => {
  it('exposes an accessible meter clamped to its range', async () => {
    const fixture = TestBed.createComponent(ProgressMeter);
    fixture.componentRef.setInput('label', 'Nights this year');
    fixture.componentRef.setInput('value', 95);
    fixture.componentRef.setInput('max', 90);
    fixture.componentRef.setInput('unit', 'nights');
    await fixture.whenStable();

    const meter: HTMLElement = fixture.nativeElement.querySelector('[role="meter"]');
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('90');
    expect(meter.getAttribute('aria-valuenow')).toBe('90');
    expect(meter.getAttribute('aria-valuetext')).toBe('95 of 90 nights, 5 over the limit');
    const labelId = meter.getAttribute('aria-labelledby');
    expect(fixture.nativeElement.querySelector(`#${labelId}`)?.textContent).toBe(
      'Nights this year',
    );
  });

  it('keeps a short visible value in compact mode, so tone is not the only signal', async () => {
    const fixture = TestBed.createComponent(ProgressMeter);
    fixture.componentRef.setInput('label', 'Shoreditch Loft');
    fixture.componentRef.setInput('value', 71);
    fixture.componentRef.setInput('max', 90);
    fixture.componentRef.setInput('compact', true);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.sr-only')?.textContent).toContain('Shoreditch Loft');
    const value = element.querySelector('[role="meter"] + span');
    expect(value?.textContent).toBe('71/90');
    expect(value?.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('.bg-warning-600')).not.toBeNull();
  });
});
