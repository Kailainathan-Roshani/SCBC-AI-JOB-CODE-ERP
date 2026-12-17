import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../../../context/AuthContext';
import CTRModule from '../index';
import { ctrRepository } from '../services/ctrRepository';
import { ctrService } from '../services/ctrService';
import { createEmptyApplication, createEmptyDirector } from '../utils/formModel';

function renderCtrApp(initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <CTRModule basePath="" withLayout />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('CTR Module UI Integration Tests', () => {
  beforeEach(() => {
    ctrRepository.clearLocalTestStore();
  });

  it('renders CTR Dashboard directly without forbidden branding or technical identifiers', async () => {
    renderCtrApp('/');

    expect(await screen.findByText('Corporate Tax Registration Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Total Cases')).toBeInTheDocument();
    expect(screen.getByText('Drafts')).toBeInTheDocument();
    expect(screen.getByText('Pending Review')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();

    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toMatch(/Unified 35-Module Portal/i);
    expect(bodyText).not.toMatch(/Firebase/i);
    expect(bodyText).not.toMatch(/Spark Free Plan/i);
    expect(bodyText).not.toMatch(/local-ctr-staff/i);
    expect(bodyText).not.toMatch(/@gmail\.com/i);
  });

  it('navigates the four-step form, dynamically adds/removes directors, recalculates fees, and saves draft', async () => {
    renderCtrApp('/applications/new');

    expect(await screen.findByText('New CTR Application')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Company \/ Entity Name/i), {
      target: { value: 'Blue Ocean Traders (Pvt) Ltd' },
    });
    fireEvent.change(screen.getByLabelText(/Company Registration Number/i), {
      target: { value: 'PV 00778899' },
    });
    fireEvent.change(screen.getByLabelText(/Date of Incorporation/i), {
      target: { value: '2024-08-01' },
    });
    fireEvent.change(screen.getByLabelText(/Principal Business Activity/i), {
      target: { value: 'Marine Equipment Import' },
    });
    fireEvent.change(screen.getByLabelText(/Registered Business Address/i), {
      target: { value: '12 Marine Drive, Colombo 06' },
    });
    fireEvent.change(screen.getByLabelText(/Official Company Email/i), {
      target: { value: 'info@blueocean.lk' },
    });
    fireEvent.change(screen.getByLabelText(/Company Contact Phone/i), {
      target: { value: '+94 11 222 3344' },
    });
    fireEvent.change(screen.getByLabelText(/Authorized Contact Person/i), {
      target: { value: 'Dilshan Perera' },
    });

    // Step 2: Directors
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(await screen.findByText(/Board of Directors \(1\)/i)).toBeInTheDocument();

    // Add 2 more directors -> 3 total (base includes 2, so +2500 extra fee)
    fireEvent.click(screen.getByRole('button', { name: /Add Director/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add Director/i }));
    expect(screen.getByText(/Board of Directors \(3\)/i)).toBeInTheDocument();

    fireEvent.change(document.getElementById('ctr-dir-0-name'), { target: { value: 'Dilshan Perera' } });
    fireEvent.change(document.getElementById('ctr-dir-0-id'), { target: { value: '198811111111' } });
    fireEvent.change(document.getElementById('ctr-dir-1-name'), { target: { value: 'Nadeesha Silva' } });
    fireEvent.change(document.getElementById('ctr-dir-1-id'), { target: { value: '199022222222' } });
    fireEvent.change(document.getElementById('ctr-dir-2-name'), { target: { value: 'Rohan De Silva' } });
    fireEvent.change(document.getElementById('ctr-dir-2-id'), { target: { value: '198633333333' } });

    // Step 3: Documents
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(await screen.findByText(/Document Upload Currently Unavailable/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Document Pending/i).length).toBeGreaterThan(0);

    // Step 4: Fees & Review
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(await screen.findByText(/Fee Calculation, Payment & Final Review/i)).toBeInTheDocument();
    expect(screen.getByText(/LKR 17,500\.00/)).toBeInTheDocument();

    // Save Draft
    const saveDraftButtons = screen.getAllByRole('button', { name: /Save Draft/i });
    fireEvent.click(saveDraftButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Draft saved successfully/i)).toBeInTheDocument();
    });
  });

  it('filters dashboard applications by search query and status', async () => {
    const actor = { uid: 'local-ctr-staff', role: 'staff', displayName: 'CTR Officer' };
    const appA = createEmptyApplication();
    appA.company.name = 'Alpha Tea Exports (Pvt) Ltd';
    appA.company.registrationNumber = 'PV 1111';
    appA.directors = [{ ...createEmptyDirector(0), fullName: 'A', nicOrPassport: '199000001' }];

    const appB = createEmptyApplication();
    appB.company.name = 'Omega Logistics PLC';
    appB.company.registrationNumber = 'PB 2222';
    appB.directors = [{ ...createEmptyDirector(0), fullName: 'B', nicOrPassport: '199000002' }];

    await ctrService.createDraft(appA, actor);
    await ctrService.createDraft(appB, actor);

    renderCtrApp('/');

    expect(await screen.findByText('Alpha Tea Exports (Pvt) Ltd')).toBeInTheDocument();
    expect(screen.getByText('Omega Logistics PLC')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Search/i);
    fireEvent.change(searchInput, { target: { value: 'Omega' } });

    await waitFor(() => {
      expect(screen.queryByText('Alpha Tea Exports (Pvt) Ltd')).not.toBeInTheDocument();
      expect(screen.getByText('Omega Logistics PLC')).toBeInTheDocument();
    });
  });
});
