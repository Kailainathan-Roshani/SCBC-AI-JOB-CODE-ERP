import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

describe('Form 15 Application Shell & Workflow', () => {
  it('starts directly on Company Details with no Login, Register, or Dashboard', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Company Details' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Registered Company Name/i)).toBeInTheDocument();

    expect(screen.queryByText(/Sign In/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Create Account/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dashboard/i)).not.toBeInTheDocument();
  });

  it('navigates across all 12 Form 15 modules via sidebar steps', () => {
    render(<App />);

    const expectedModules = [
      'Company Details',
      'Share Capital',
      'Shareholders',
      'Directors & Secretary',
      'Auditor & Accounting Records',
      'AGM Details',
      'Beneficial Ownership',
      'Attachments',
      'Declaration',
      'Review & Submit',
      'Payment',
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
  });

  it('shows validation errors when submitting empty Company Details', () => {
    render(<App />);
    const submitBtn = screen.getByRole('button', { name: /Save & Continue to Share Capital/i });
    fireEvent.click(submitBtn);
    expect(screen.getByText(/Company name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Registration number is required/i)).toBeInTheDocument();
  });
});
