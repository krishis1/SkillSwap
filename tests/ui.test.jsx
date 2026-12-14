import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../src/App.jsx';

describe('SkillSwap React UI End-to-End Integration', () => {
  let consoleErrorSpy;
  let consoleWarnSpy;

  beforeEach(() => {
    localStorage.clear();
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(consoleWarnSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
  });

  function switchMember(memberId) {
    const select = screen.getByLabelText(/Active member/i);
    fireEvent.change(select, { target: { value: memberId } });
  }

  function clickNav(label) {
    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    const btn = within(nav).getByRole('button', { name: new RegExp(label, 'i') });
    fireEvent.click(btn);
  }

  it('verifies landing roll number, hero headline, disabled self-offers and Fully Booked, and combined filters', () => {
    render(<App />);

    expect(screen.getAllByText(/Roll Number:\s*2601010009/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Teach what you know\./i)).toBeTruthy();
    expect(screen.getAllByRole('article').length).toBe(15);

    // Aarav's self-offers are disabled
    const selfButtons = screen.getAllByRole('button', { name: /Self-Booking Disabled/i });
    expect(selfButtons.length).toBe(3);
    selfButtons.forEach((btn) => expect(btn.disabled).toBe(true));

    // Fully booked offer is disabled
    const fullyBookedBtn = screen.getByRole('button', { name: /Fully Booked/i });
    expect(fullyBookedBtn.disabled).toBe(true);

    // Combined filters: search "VIKRAM" + Engineering + Advanced
    fireEvent.change(screen.getByLabelText(/Search skill or mentor/i), {
      target: { value: 'VIKRAM' },
    });
    fireEvent.change(screen.getByLabelText(/^Category$/i), {
      target: { value: 'Engineering' },
    });
    fireEvent.change(screen.getByLabelText(/^Level$/i), {
      target: { value: 'Advanced' },
    });

    expect(screen.getByText(/System Design Mock Interview/i)).toBeTruthy();
    expect(screen.getAllByRole('article').length).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
    expect(screen.getAllByRole('article').length).toBe(15);

    // Quick category filter chip + sorting verification
    fireEvent.click(screen.getByRole('button', { name: /^Data & AI$/i }));
    expect(screen.getAllByRole('article').length).toBe(3);
    fireEvent.change(screen.getByLabelText(/Sort By/i), { target: { value: 'cost-desc' } });
    const sortedTitles = screen
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(sortedTitles[0]).toBe('Intro to Transformer Embeddings & RAG'); // 5 cr
    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
  });

  it('verifies overlapping interval rejection and valid back-to-back booking in UI', () => {
    render(<App />);

    // Book SQL Query Optimization & Indexing (tomorrow 10:00-10:30, 30m, 3 cr)
    const sqlCard = screen
      .getByRole('heading', { level: 3, name: 'SQL Query Optimization & Indexing' })
      .closest('article');
    fireEvent.click(within(sqlCard).getByRole('button', { name: /Book Time Slot/i }));
    let dlg = screen.getByRole('dialog');
    // Pick the 10:00 AM slot (first available slot)
    fireEvent.click(within(dlg).getByRole('button', { name: /Confirm Booking \(3 cr\)/i }));
    expect(within(dlg).getByText(/Booking Confirmed/i)).toBeTruthy();
    fireEvent.click(within(dlg).getByRole('button', { name: /Back to Marketplace/i }));

    // Open Python Pandas Data Cleaning Lab (has 10:15 overlap and 10:30 back-to-back)
    const pandasCard = screen
      .getByRole('heading', { level: 3, name: 'Python Pandas Data Cleaning Lab' })
      .closest('article');
    fireEvent.click(within(pandasCard).getByRole('button', { name: /Book Time Slot/i }));
    dlg = screen.getByRole('dialog');

    // Verify occupied slot radio is disabled and overlap badge exists
    const radios = within(dlg).getAllByRole('radio');
    expect(radios.some((r) => r.disabled)).toBe(true);
    expect(within(dlg).getByText(/Overlaps BK-1012/i)).toBeTruthy();

    // Attempt to book overlapping 10:15 slot -> rejected
    const overlapRadio = within(dlg).getByText(/Overlaps BK-1012/i).closest('label').querySelector('input');
    fireEvent.click(overlapRadio);
    fireEvent.click(within(dlg).getByRole('button', { name: /Confirm Booking \(2 cr\)/i }));
    expect(within(dlg).getByRole('alert').textContent).toMatch(/Overlaps/i);

    // Select 10:30 back-to-back slot -> succeeds!
    const openRadio = within(dlg).getAllByText(/^Open$/)[0].closest('label').querySelector('input');
    fireEvent.click(openRadio);
    fireEvent.click(within(dlg).getByRole('button', { name: /Confirm Booking \(2 cr\)/i }));
    expect(within(dlg).getByText(/Booking Confirmed/i)).toBeTruthy();
    expect(within(dlg).getByText(/5 credits remaining/i)).toBeTruthy();
  });

  it('executes 10 - 3 = 7 booking flow, insufficient 4 vs 5, and 4th booking block', () => {
    render(<App />);

    // 1. Aarav (10 cr) books SQL Query Optimization & Indexing (3 cr)
    const sqlHeading = screen.getByRole('heading', {
      level: 3,
      name: 'SQL Query Optimization & Indexing',
    });
    const sqlCard = sqlHeading.closest('article');
    fireEvent.click(within(sqlCard).getByRole('button', { name: /Book Time Slot/i }));

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Confirm Booking \(3 cr\)/i }));

    expect(within(dialog).getByText(/Booking Confirmed/i)).toBeTruthy();
    expect(within(dialog).getByText(/BK-1012/)).toBeTruthy();
    expect(within(dialog).getByText(/7 credits remaining/i)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: /Back to Marketplace/i }));

    // Wallet reflects 10 base - 3 ledger = 7 cr and conserved 50/50
    clickNav('Credit Wallet');
    expect(screen.getByText('10 base -3 ledger = 7 cr')).toBeTruthy();
    expect(screen.getByText(/50\/50 cr/i)).toBeTruthy();

    // 2. Priya (4 cr, 2 active bookings) tries 5 cr offer -> rejected for insufficient credits
    clickNav('Marketplace');
    switchMember('mem_2');
    const ragCard = screen
      .getByRole('heading', { level: 3, name: 'Intro to Transformer Embeddings & RAG' })
      .closest('article');
    fireEvent.click(within(ragCard).getByRole('button', { name: /Book Time Slot/i }));
    const ragDialog = screen.getByRole('dialog');
    fireEvent.click(within(ragDialog).getByRole('button', { name: /Confirm Booking \(5 cr\)/i }));
    expect(within(ragDialog).getByRole('alert').textContent).toMatch(/Insufficient credits/i);
    fireEvent.click(within(ragDialog).getByRole('button', { name: /Close booking modal/i }));

    // 3. Vikram (6 cr, 3/3 active bookings) tries 1 cr offer -> rejected for 4th booking limit
    switchMember('mem_5');
    const gitCard = screen
      .getByRole('heading', { level: 3, name: 'Clean Git Workflows & PR Reviews' })
      .closest('article');
    fireEvent.click(within(gitCard).getByRole('button', { name: /Book Time Slot/i }));
    const gitDialog = screen.getByRole('dialog');
    fireEvent.click(within(gitDialog).getByRole('button', { name: /Confirm Booking \(1 cr\)/i }));
    expect(within(gitDialog).getByRole('alert').textContent).toMatch(/Active booking limit reached/i);
  });

  it('handles My Sessions cancellations (refund 1, refund 0, full refund + slot release) and ratings', () => {
    render(<App />);

    // Priya late cancels BK-1007 (cost 3 -> refund 1) and BK-1006 (cost 1 -> refund 0)
    switchMember('mem_2');
    clickNav('My Sessions');

    const bk1007Card = screen.getByText('BK-1007').closest('article');
    fireEvent.click(within(bk1007Card).getByRole('button', { name: /Cancel Session/i }));
    let confirmDlg = screen.getByRole('dialog');
    expect(within(confirmDlg).getByText(/\+1 cr/)).toBeTruthy();
    fireEvent.click(within(confirmDlg).getByRole('button', { name: /Confirm Cancellation/i }));

    const bk1006Card = screen.getByText('BK-1006').closest('article');
    fireEvent.click(within(bk1006Card).getByRole('button', { name: /Cancel Session/i }));
    confirmDlg = screen.getByRole('dialog');
    expect(within(confirmDlg).getByText(/\+0 cr/)).toBeTruthy();
    fireEvent.click(within(confirmDlg).getByRole('button', { name: /Confirm Cancellation/i }));

    // Wallet records +0 refund entry and +1 refund summary/table
    clickNav('Credit Wallet');
    expect(screen.getAllByText('+0 cr').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('+1 cr').length).toBeGreaterThanOrEqual(1);

    // Rohan cancels BK-1009 (>=2h -> +2 cr full refund + slot release) and rates BK-1004
    switchMember('mem_3');
    clickNav('My Sessions');
    const bk1009Card = screen.getByText('BK-1009').closest('article');
    fireEvent.click(within(bk1009Card).getByRole('button', { name: /Cancel Session/i }));
    confirmDlg = screen.getByRole('dialog');
    expect(within(confirmDlg).getByText(/\+2 cr/)).toBeTruthy();
    fireEvent.click(within(confirmDlg).getByRole('button', { name: /Confirm Cancellation/i }));

    // Rate completed session BK-1004
    const bk1004Card = screen.getByText('BK-1004').closest('article');
    fireEvent.click(within(bk1004Card).getByRole('button', { name: /Rate Session/i }));
    const rateDlg = screen.getByRole('dialog');
    fireEvent.click(within(rateDlg).getByRole('button', { name: /Submit Rating/i }));
    expect(within(screen.getByText('BK-1004').closest('article')).getByText(/Rating Submitted/i)).toBeTruthy();

    // Check Marketplace reflects released slot on Ableton (2 -> 3 open) and 5.0 (1) rating on Rapid Wireframing
    clickNav('Marketplace');
    const abletonCard = screen
      .getByRole('heading', { level: 3, name: 'Ableton Beatmaking & EQ Fundamentals' })
      .closest('article');
    expect(within(abletonCard).getByText(/3 slots open/i)).toBeTruthy();

    const wireframeCard = screen
      .getByRole('heading', { level: 3, name: 'Rapid Wireframing for Hackathon MVPs' })
      .closest('article');
    expect(within(wireframeCard).getByText('5.0')).toBeTruthy();
  });

  it('handles Mentor Desk completion guards, offer validation, persistence across reload, and Reset Demo', async () => {
    const firstRender = render(<App />);

    // Aarav goes to Mentor Desk
    clickNav('Mentor Desk');

    // Premature completion blocked on BK-1008
    fireEvent.click(screen.getByRole('button', { name: /Complete \(Not Started\)/i }));
    expect(screen.getAllByText(/Premature completion blocked/i).length).toBeGreaterThanOrEqual(1);

    // Valid completion on BK-1005 -> credits +3 cr (10 -> 13)
    fireEvent.click(screen.getByRole('button', { name: /Complete & Claim \+3 cr/i }));
    const compDlg = screen.getByRole('dialog');
    fireEvent.click(within(compDlg).getByRole('button', { name: /Complete & Claim \+3 cr/i }));
    expect(screen.getByText('Credited +3 cr')).toBeTruthy();

    // Invalid Create Offer submission (empty title, no slots)
    fireEvent.click(screen.getByRole('button', { name: /Publish Skill Offer/i }));
    expect(screen.getAllByText(/Title is required/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Add at least one valid future slot/i)).toBeTruthy();

    // Valid Create Offer submission
    fireEvent.change(screen.getByLabelText(/Offer Title/i), {
      target: { value: 'GraphQL Schema Design Clinic' },
    });
    fireEvent.click(screen.getByRole('button', { name: /\+1 day/i }));
    fireEvent.click(screen.getByRole('button', { name: /Publish Skill Offer/i }));

    // Verify persistence across simulated reload
    switchMember('mem_4');
    firstRender.unmount();

    render(<App />);
    const selectAfterReload = screen.getByLabelText(/Active member/i);
    expect(selectAfterReload.value).toBe('mem_4');
    expect(
      screen.getByRole('heading', { level: 3, name: 'GraphQL Schema Design Clinic' })
    ).toBeTruthy();

    // Reset Demo restores mem_1 (Aarav) with 10 cr and 15 offers
    fireEvent.click(screen.getByRole('button', { name: /Reset Demo Data/i }));
    const resetDlg = screen.getByRole('dialog');
    fireEvent.click(within(resetDlg).getByRole('button', { name: /^Reset Demo$/i }));

    await waitFor(() => {
      expect(screen.getAllByRole('article').length).toBe(15);
    });
    expect(screen.getByLabelText(/Active member/i).value).toBe('mem_1');
  });

  it('renders dark and light modes across every page and mobile drawer navigation cleanly', () => {
    render(<App />);

    // Open and close mobile drawer
    fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/i }));
    expect(screen.getByRole('dialog', { name: /Mobile navigation/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Close navigation menu/i }));

    // Collapsible desktop sidebar
    fireEvent.click(screen.getByRole('button', { name: /Collapse sidebar/i }));
    expect(screen.getByRole('button', { name: /Expand sidebar/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Expand sidebar/i }));

    // Category recommendations shown on landing Marketplace
    expect(screen.getByText(/Recommended for Aarav Mehta/i)).toBeTruthy();

    // Switch to dark mode and visit every page to verify zero runtime/console issues
    fireEvent.click(screen.getByRole('button', { name: /Switch to dark mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    switchMember('mem_2');
    clickNav('My Sessions');
    expect(screen.getByRole('heading', { level: 1, name: /My Sessions/i })).toBeTruthy();

    clickNav('Credit Wallet');
    expect(screen.getByRole('button', { name: /Export Ledger CSV/i })).toBeTruthy();
    expect(screen.getByText(/Interactive Ledger Flow/i)).toBeTruthy();

    clickNav('Mentor Desk');
    expect(screen.getByRole('heading', { level: 1, name: /Mentor Desk/i })).toBeTruthy();

    clickNav('Schedule Calendar');
    expect(screen.getByRole('heading', { level: 1, name: /7-Day Schedule Calendar/i })).toBeTruthy();

    clickNav('Mentor Leaderboard');
    expect(screen.getByRole('heading', { level: 1, name: /Mentor Leaderboard/i })).toBeTruthy();
    expect(screen.getAllByText(/\+4 cr/).length).toBeGreaterThanOrEqual(1);

    // Switch back to light mode and visit Marketplace
    fireEvent.click(screen.getByRole('button', { name: /Switch to light mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    clickNav('Marketplace');
    expect(screen.getByText(/Teach what you know\./i)).toBeTruthy();
  });

  it('respects system dark mode preference initially when localStorage has no saved theme', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    render(<App />);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    window.matchMedia = originalMatchMedia;
  });
});
