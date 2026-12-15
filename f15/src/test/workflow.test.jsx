import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

vi.mock('../firebase/firestoreService', () => ({
  COLLECTIONS: {
    COMPANIES: 'companies',
    SHARE_CAPITAL: 'shareCapital',
    SHAREHOLDERS: 'shareholders',
    DIRECTORS: 'directors',
    SECRETARIES: 'secretaries',
    AUDITORS: 'auditors',
    ACCOUNTING_RECORDS: 'accountingRecords',
    AGM_DETAILS: 'agmDetails',
    BENEFICIAL_OWNERS: 'beneficialOwners',
    ATTACHMENTS: 'attachments',
    DECLARATIONS: 'declarations',
    APPLICATIONS: 'form15Applications',
    PAYMENTS: 'payments',
    SUBMISSION_RECORDS: 'submissionRecords',
  },
  listAllApplications: vi.fn(async () => [
    {
      id: 'app-1',
      referenceNumber: 'F15-20261214-AAA11',
      companyName: 'Orion Ventures Ltd',
      registrationNumber: 'PV 11223',
      status: 'Completed',
      completedSteps: { 'company-details': true, 'share-capital': true },
      updatedAt: new Date('2026-12-10T10:00:00Z'),
    },
    {
      id: 'app-2',
      referenceNumber: 'F15-20261214-BBB22',
      companyName: 'Delta Logistics Pvt',
      registrationNumber: 'PV 44556',
      status: 'Draft',
      completedSteps: { 'company-details': true },
      updatedAt: new Date('2026-12-12T10:00:00Z'),
    },
  ]),
  loadFullApplicationBundle: vi.fn(async (id) => ({
    application: {
      id,
      referenceNumber: 'F15-20261214-AAA11',
      companyName: 'Orion Ventures Ltd',
      registrationNumber: 'PV 11223',
      status: 'Completed',
      completedSteps: { 'company-details': true, 'share-capital': true },
    },
    company: {
      companyName: 'Orion Ventures Ltd',
      registrationNumber: 'PV 11223',
    },
    shareCapital: [],
    shareholders: [],
    directors: [],
    secretary: null,
    auditor: null,
    accountingRecord: null,
    agmDetail: null,
    beneficialOwners: [],
    attachments: [],
    declaration: null,
    payments: [],
    submissionRecord: null,
  })),
  createRecord: vi.fn(),
  upsertRecord: vi.fn(),
  updateRecord: vi.fn(),
  deleteRecord: vi.fn(),
  deleteApplicationCascade: vi.fn(),
}));

describe('Form 15 Application Shell & Workflow', () => {
  it('starts directly on Company Details with no Login or Register screen', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Registered Company Name/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { name: 'Company Details' })).toBeInTheDocument();
    expect(screen.queryByText(/Sign In/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Create Account/i)).not.toBeInTheDocument();
  });

  it('opens the Dashboard from the sidebar and displays all required sections', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Registered Company Name/i)).toBeInTheDocument();
    });

    const dashNavBtn = screen
      .getAllByRole('button', { name: /Dashboard/i })
      .find((el) => el.className.includes('sidebar-step'));
    expect(dashNavBtn).toBeDefined();
    fireEvent.click(dashNavBtn);

    expect(screen.getByText(/Welcome to the/i)).toBeInTheDocument();
    expect(screen.getAllByText('Total Applications').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Pending Applications')).toBeInTheDocument();
    expect(screen.getByText('Approved Applications')).toBeInTheDocument();
    expect(screen.getByText('Rejected Applications')).toBeInTheDocument();
    expect(screen.getByText('Application Status Overview')).toBeInTheDocument();
    expect(screen.getByText('Monthly Application Statistics')).toBeInTheDocument();
    expect(screen.getByText(/Current Application Progress/i)).toBeInTheDocument();
    expect(screen.getByText('Quick Actions')).toBeInTheDocument();
    expect(screen.getByText('Recent Applications')).toBeInTheDocument();
    expect(screen.getByText('Recent Activities')).toBeInTheDocument();
    expect(screen.getByText('Delta Logistics Pvt')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Edit Company Details/i }));
    expect(screen.getByRole('heading', { name: 'Company Details' })).toBeInTheDocument();
  });

  it('removes the top navigation links and stepper, then navigates the 10 remaining modules', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Registered Company Name/i)).toBeInTheDocument();
    });

    const topbar = screen.getByRole('banner');
    expect(topbar).toHaveTextContent('FORM 15');
    expect(topbar).toHaveTextContent('Filings');
    expect(topbar).toHaveTextContent('New Return');
    expect(topbar).toHaveTextContent('Save Draft');
    expect(topbar).not.toHaveTextContent('Dashboard');
    expect(topbar).not.toHaveTextContent('Company Details');
    expect(topbar).not.toHaveTextContent('Review & Submit');
    expect(topbar).not.toHaveTextContent('Payment');
    expect(topbar).not.toHaveTextContent('Confirmation');
    expect(screen.queryByLabelText('Step Progress')).not.toBeInTheDocument();

    const expectedModules = [
      'Company Details',
      'Share Capital',
      'Shareholders',
      'Directors & Secretary',
      'Auditor & Accounting Records',
      'AGM Details',
      'Beneficial Ownership',
      'Attachments',
      'Review & Submit',
      'Submission Confirmation',
    ];

    expectedModules.forEach((title) => {
      const btn = screen
        .getAllByRole('button')
        .find((el) => el.className.includes('sidebar-step') && el.textContent.includes(title));
      expect(btn).toBeDefined();
      fireEvent.click(btn);
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    });
    expect(screen.queryByRole('heading', { name: 'Declaration' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Payment' })).not.toBeInTheDocument();
  }, 15000);

  it('shows validation errors when submitting empty Company Details', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Registered Company Name/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /New Return/i }));
    const submitBtn = screen.getByRole('button', { name: /Save & Continue to Share Capital/i });
    fireEvent.click(submitBtn);
    expect(screen.getByText(/Company name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Registration number is required/i)).toBeInTheDocument();
  });
});
