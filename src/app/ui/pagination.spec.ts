import { TestBed } from '@angular/core/testing';
import { Pagination, pageRangeLabel, pageWindow } from './pagination';

describe('pageWindow', () => {
  it('computes the visible range of a middle page', () => {
    expect(pageWindow(2, 25, 132)).toEqual({
      page: 2,
      pageCount: 6,
      from: 26,
      to: 50,
      total: 132,
      hasPrevious: true,
      hasNext: true,
    });
  });

  it('handles the first and the last, partial page', () => {
    expect(pageWindow(1, 25, 132)).toMatchObject({
      from: 1,
      to: 25,
      hasPrevious: false,
      hasNext: true,
    });
    expect(pageWindow(6, 25, 132)).toMatchObject({
      from: 126,
      to: 132,
      hasPrevious: true,
      hasNext: false,
    });
  });

  it('clamps pages outside the range', () => {
    expect(pageWindow(99, 25, 132)).toMatchObject({ page: 6, from: 126, to: 132 });
    expect(pageWindow(0, 25, 132)).toMatchObject({ page: 1, from: 1 });
  });

  it('treats an empty result as one empty page', () => {
    expect(pageWindow(1, 25, 0)).toEqual({
      page: 1,
      pageCount: 1,
      from: 0,
      to: 0,
      total: 0,
      hasPrevious: false,
      hasNext: false,
    });
  });

  it('labels the range', () => {
    expect(pageRangeLabel(pageWindow(1, 25, 132))).toBe('1–25 of 132');
    expect(pageRangeLabel(pageWindow(3, 500, 1320))).toBe('1,001–1,320 of 1,320');
    expect(pageRangeLabel(pageWindow(1, 25, 0))).toBe('No results');
  });
});

describe('Pagination', () => {
  it('emits the next page and ignores unavailable directions', async () => {
    const fixture = TestBed.createComponent(Pagination);
    fixture.componentRef.setInput('page', 1);
    fixture.componentRef.setInput('pageSize', 25);
    fixture.componentRef.setInput('total', 40);
    const pages: number[] = [];
    fixture.componentInstance.pageChange.subscribe((page) => pages.push(page));
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('1–25 of 40');
    const [previous, next] = Array.from(element.querySelectorAll('button'));
    expect(previous?.getAttribute('aria-label')).toBe('Previous page');
    expect(previous?.getAttribute('aria-disabled')).toBe('true');

    previous?.click();
    next?.click();
    expect(pages).toEqual([2]);
  });
});
