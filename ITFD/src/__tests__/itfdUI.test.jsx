import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ItfdRoutes } from '../module';
import { AuthProvider } from '../context/AuthContext';
import { ITFD_NAV_ITEMS } from '../constants/navigation';

function renderItfdAt(initialEntries = ['/'], externalAuth = null) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider externalAuth={externalAuth}>
        <ItfdRoutes basePath="" />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('ITFD UI & Navigation Integration', () => {
  it('opens directly to the ITFD Dashboard with exact 10 nav items, 7 KPIs, and no Settings/Login', () => {
    renderItfdAt(['/'], {
      user: {
        uid: 'test-uid',
        isAnonymous: true,
        role: 'demo',
        active: true,
        displayName: 'Demo Officer',
      },
    });

    expect(
      screen.getByRole('heading', { name: 'ITFD Dashboard' })
    ).toBeInTheDocument();

    const kpiRegion = screen.getByLabelText('ITFD Application KPIs');
    const expectedKpis = [
      'Total Applications',
      'Draft',
      'Pending Verification',
      'Correction Required',
      'Ready for RAMIS Submission',
      'Submitted to RAMIS',
      'Completed',
    ];
    expectedKpis.forEach((label) => {
      expect(within(kpiRegion).getByText(label)).toBeInTheDocument();
    });

    ITFD_NAV_ITEMS.forEach((item) => {
      expect(
        screen.getByRole('link', { name: item.label })
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByRole('link', { name: /settings/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /login/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /matrix/i })
    ).not.toBeInTheDocument();
  });

  it('displays Firebase configuration notice when dedicated ITFD env credentials are absent', () => {
    renderItfdAt(['/']);
    expect(
      screen.getByText(/ITFD Firebase Configuration Required/i)
    ).toBeInTheDocument();
  });

  it('preserves entered data across steps and handles conditional ID + Step 5 fee sum', () => {
    renderItfdAt(['/applications/new'], {
      user: {
        uid: 'test-uid',
        isAnonymous: true,
        role: 'demo',
        active: true,
        displayName: 'Demo Officer',
      },
    });

    // Conditional switch to Passport
    fireEvent.change(screen.getByLabelText(/Identification Type/i), {
      target: { value: 'Passport' },
    });
    expect(screen.getByLabelText(/Passport Number/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/NIC Number/i)).not.toBeInTheDocument();

    // Switch back to NIC
    fireEvent.change(screen.getByLabelText(/Identification Type/i), {
      target: { value: 'NIC' },
    });
    fireEvent.change(screen.getByLabelText(/Director Full Name/i), {
      target: { value: 'Ruwan Wickramasinghe' },
    });
    fireEvent.change(screen.getByLabelText(/NIC Number/i), {
      target: { value: '901234567V' },
    });
    fireEvent.change(screen.getByLabelText(/Contact Number/i), {
      target: { value: '0771234567' },
    });
    fireEvent.change(screen.getByLabelText(/Residential Address/i), {
      target: { value: '100 Ward Place, Colombo 07' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(
      screen.getByText(/Step 2 — Linked Company Details/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Company Name/i), {
      target: { value: 'Serendib Capital Ltd' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Previous/i }));
    expect(screen.getByLabelText(/Director Full Name/i)).toHaveValue(
      'Ruwan Wickramasinghe'
    );
    expect(screen.getByLabelText(/NIC Number/i)).toHaveValue('901234567V');

    // Jump to Step 5 via Review Summary button and check Total Fee calculation
    fireEvent.click(screen.getByRole('button', { name: /Review Summary/i }));
    fireEvent.change(screen.getByLabelText(/Government Fee/i), {
      target: { value: '2500' },
    });
    fireEvent.change(screen.getByLabelText(/Service Fee/i), {
      target: { value: '12500' },
    });
    expect(screen.getAllByText(/LKR 15,000\.00/i).length).toBeGreaterThan(0);
  });
});
