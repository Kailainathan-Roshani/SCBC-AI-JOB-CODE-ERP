import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import TaxBreakdownCard from '../components/TaxBreakdownCard.jsx';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';
import { getTaxRules, listFilings } from '../services/firestoreService.js';
import { formatLKR } from '../utils/formatters.js';
import { calculateTax } from '../utils/taxCalculator.js';
import { toNumber } from '../utils/validation.js';

export default function TaxCalculationsPage() {
  const [year, setYear] = useState(ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 1]);
  const [rules, setRules] = useState(null);
  const [filings, setFilings] = useState([]);
  const [input, setInput] = useState({
    totalGross: '',
    otherAssessable: '',
    employeeEPF: '',
    employerETF: '',
    otherDeductions: '',
    apit: '',
    credits: '',
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [r, f] = await Promise.all([getTaxRules(year), listFilings(year)]);
      if (!cancelled) {
        setRules(r);
        setFilings(f);
      }
    })();
    return () => { cancelled = true; };
  }, [year]);

  const calc = calculateTax(
    {
      assessmentYear: year,
      totalGross: toNumber(input.totalGross),
      otherAssessable: toNumber(input.otherAssessable),
      employeeEPF: toNumber(input.employeeEPF),
      employerETF: toNumber(input.employerETF),
      otherDeductions: toNumber(input.otherDeductions),
      apit: toNumber(input.apit),
      credits: toNumber(input.credits),
    },
    rules
  );

  return (
    <div>
      <div className="itfp-page-head">
        <div>
          <h2>ITFP Tax Calculations</h2>
          <p>Verify progressive slab calculations using the selected Assessment Year&apos;s Firestore tax rules</p>
        </div>
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          style={{ width: 'auto', minWidth: 160 }}
        >
          {ASSESSMENT_YEARS.map((y) => <option key={y} value={y}>AY {y}</option>)}
        </select>
      </div>

      <div className="itfp-card">
        <h3 style={{ marginTop: 0, fontSize: 15 }}>Quick Calculation Simulator (Not Saved)</h3>
        <div className="itfp-form-grid">
          <div className="itfp-field">
            <label>Total Gross Employment Income (LKR)</label>
            <input inputMode="decimal" value={input.totalGross} onChange={(e) => setInput({ ...input, totalGross: e.target.value })} placeholder="0.00" />
          </div>
          <div className="itfp-field">
            <label>Other Assessable Income (LKR)</label>
            <input inputMode="decimal" value={input.otherAssessable} onChange={(e) => setInput({ ...input, otherAssessable: e.target.value })} placeholder="0.00" />
          </div>
          <div className="itfp-field">
            <label>Employee EPF (LKR)</label>
            <input inputMode="decimal" value={input.employeeEPF} onChange={(e) => setInput({ ...input, employeeEPF: e.target.value })} placeholder="0.00" />
          </div>
          <div className="itfp-field">
            <label>Employer ETF (LKR)</label>
            <input inputMode="decimal" value={input.employerETF} onChange={(e) => setInput({ ...input, employerETF: e.target.value })} placeholder="0.00" />
          </div>
          <div className="itfp-field">
            <label>Qualifying Deductions (LKR)</label>
            <input inputMode="decimal" value={input.otherDeductions} onChange={(e) => setInput({ ...input, otherDeductions: e.target.value })} placeholder="0.00" />
          </div>
          <div className="itfp-field">
            <label>APIT Deducted (LKR)</label>
            <input inputMode="decimal" value={input.apit} onChange={(e) => setInput({ ...input, apit: e.target.value })} placeholder="0.00" />
          </div>
          <div className="itfp-field">
            <label>Eligible Tax Credits (LKR)</label>
            <input inputMode="decimal" value={input.credits} onChange={(e) => setInput({ ...input, credits: e.target.value })} placeholder="0.00" />
          </div>
        </div>
      </div>

      <TaxBreakdownCard calc={calc} assessmentYear={year} />

      <div className="itfp-card">
        <h3 style={{ marginTop: 0, fontSize: 15 }}>Saved Filings — AY {year}</h3>
        <div className="itfp-table-wrap">
          <table className="itfp-table">
            <thead>
              <tr>
                <th>Taxpayer</th>
                <th>TIN</th>
                <th style={{ textAlign: 'right' }}>Assessable</th>
                <th style={{ textAlign: 'right' }}>Taxable</th>
                <th style={{ textAlign: 'right' }}>Tax Payable</th>
                <th style={{ textAlign: 'right' }}>APIT</th>
                <th style={{ textAlign: 'right' }}>Balance / Refund</th>
              </tr>
            </thead>
            <tbody>
              {filings.map((f) => (
                <tr key={f.id}>
                  <td>
                    <Link to={`/itfp/filings/${f.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                      {f.fullName}
                    </Link>
                  </td>
                  <td>{f.tin}</td>
                  <td style={{ textAlign: 'right' }}>{formatLKR(f.totalAssessable || 0)}</td>
                  <td style={{ textAlign: 'right' }}>{formatLKR(f.taxableIncome || 0)}</td>
                  <td style={{ textAlign: 'right' }}>{formatLKR(f.taxPayable || 0)}</td>
                  <td style={{ textAlign: 'right' }}>{formatLKR(f.apit || 0)}</td>
                  <td style={{ textAlign: 'right' }}>
                    {Number(f.refundAmount) > 0
                      ? <span style={{ color: '#10B981' }}>Refund {formatLKR(f.refundAmount)}</span>
                      : formatLKR(f.balanceTax ?? f.taxPayable ?? 0)}
                  </td>
                </tr>
              ))}
              {!filings.length && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94A3B8', padding: 16 }}>No filings for AY {year}.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
