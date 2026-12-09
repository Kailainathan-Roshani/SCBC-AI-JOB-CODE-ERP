import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { formatLKR } from '../utils/formatters.js';

export default function TaxBreakdownCard({ calc, assessmentYear }) {
  if (!calc) return null;

  return (
    <div className="itfp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>
          Automatic Tax Calculation Summary ({assessmentYear || calc.assessmentYear || '—'})
        </h3>
        {calc.verified ? (
          <span className="itfp-badge itfp-badge-completed">
            <CheckCircle2 size={12} /> Verified IRD Rules
          </span>
        ) : (
          <span className="itfp-badge itfp-badge-pending">
            <AlertTriangle size={12} /> Rules Require Admin Verification
          </span>
        )}
      </div>

      {!calc.verified && (
        <div className="itfp-alert itfp-alert-warn">
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Verification Required:</strong> Official IRD tax rules for Assessment Year{' '}
            <b>{assessmentYear}</b> are not yet marked verified in Settings. Tax payable cannot be
            treated as final until an Admin verifies and saves the rules.
          </div>
        </div>
      )}

      <div className="itfp-table-wrap">
        <table className="itfp-table">
          <tbody>
            <tr>
              <td>Total Gross Employment Income</td>
              <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatLKR(calc.totalGross)}</td>
            </tr>
            <tr>
              <td>Other Assessable Income</td>
              <td style={{ textAlign: 'right' }}>{formatLKR(calc.otherAssessable)}</td>
            </tr>
            <tr>
              <td><strong>Total Assessable / Statutory Income</strong></td>
              <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatLKR(calc.totalAssessable)}</td>
            </tr>
            <tr>
              <td>Qualifying Deductions</td>
              <td style={{ textAlign: 'right', color: '#94A3B8' }}>- {formatLKR(calc.deductions)}</td>
            </tr>
            <tr>
              <td>Personal Relief ({assessmentYear})</td>
              <td style={{ textAlign: 'right', color: '#94A3B8' }}>- {formatLKR(calc.personalRelief)}</td>
            </tr>
            <tr>
              <td><strong>Total Taxable Income</strong></td>
              <td style={{ textAlign: 'right', fontWeight: 700, color: '#22D3EE' }}>{formatLKR(calc.taxableIncome)}</td>
            </tr>
            <tr>
              <td><strong>Gross Tax Payable (Progressive Slabs)</strong></td>
              <td style={{ textAlign: 'right', fontWeight: 700, color: '#EAB308' }}>{formatLKR(calc.taxPayable)}</td>
            </tr>
            <tr>
              <td>APIT Deducted (Employer Certificate)</td>
              <td style={{ textAlign: 'right', color: '#10B981' }}>- {formatLKR(calc.apit)}</td>
            </tr>
            <tr>
              <td>Other Eligible Tax Credits / Payments</td>
              <td style={{ textAlign: 'right', color: '#10B981' }}>- {formatLKR(calc.credits)}</td>
            </tr>
            <tr>
              <td>
                <strong>
                  {calc.position === 'REFUND'
                    ? 'Potential Refund Amount'
                    : calc.position === 'NIL'
                    ? 'Final Tax Position'
                    : 'Final Balance Tax Payable'}
                </strong>
              </td>
              <td style={{ textAlign: 'right', fontSize: 16, fontWeight: 800 }}>
                {calc.position === 'REFUND' && (
                  <span style={{ color: '#10B981' }}>{formatLKR(calc.refund)} (Refund)</span>
                )}
                {calc.position === 'PAYABLE' && (
                  <span style={{ color: '#EAB308' }}>{formatLKR(calc.finalBalance)} (Payable)</span>
                )}
                {calc.position === 'NIL' && (
                  <span style={{ color: '#22D3EE' }}>No Balance Tax (LKR 0.00)</span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {calc.breakdown.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#94A3B8', marginBottom: 6 }}>
            Slab-by-Slab Breakdown
          </div>
          <div className="itfp-table-wrap">
            <table className="itfp-table">
              <thead>
                <tr>
                  <th>Slab Range (LKR)</th>
                  <th>Taxable Slice</th>
                  <th>Rate</th>
                  <th style={{ textAlign: 'right' }}>Tax</th>
                </tr>
              </thead>
              <tbody>
                {calc.breakdown.map((b, i) => (
                  <tr key={i}>
                    <td>
                      {Number(b.from).toLocaleString()} –{' '}
                      {b.to === 'Above' ? 'Above' : Number(b.to).toLocaleString()}
                    </td>
                    <td>{formatLKR(b.amount)}</td>
                    <td>{(Number(b.rate) * 100).toFixed(0)}%</td>
                    <td style={{ textAlign: 'right' }}>{formatLKR(b.tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="itfp-alert itfp-alert-info" style={{ marginTop: 14, marginBottom: 0 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 12 }}>
          <strong>AY {assessmentYear} Disclaimer:</strong> Computed using configurable rules for Assessment Year{' '}
          {assessmentYear}. Employee EPF ({formatLKR(calc.employeeEPF)}) and Employer ETF ({formatLKR(calc.employerETF)})
          are tracked separately and excluded from automatic deductions unless expressly permitted by verified AY rules.
          {calc.sourceUrl && (
            <>
              {' '}Source: <a href={calc.sourceUrl} target="_blank" rel="noreferrer" style={{ color: '#22D3EE' }}>{calc.sourceUrl}</a>
              {calc.verifiedDate ? ` (Verified: ${calc.verifiedDate})` : ''}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
