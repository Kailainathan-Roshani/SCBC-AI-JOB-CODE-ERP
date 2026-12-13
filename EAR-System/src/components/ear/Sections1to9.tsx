import React from 'react';
import { UseFormReturn } from 'react-hook-form';
import { FiRefreshCw } from 'react-icons/fi';
import {
  EarDocumentMetadata,
  EarFormValues,
  MasterDataMap,
} from '../../types/ear';
import { formatLKR } from '../../utils/earHelpers';
import { FormField } from '../form/FormField';
import { SignaturePad } from '../form/SignaturePad';
import { UploadCard } from '../form/UploadCard';
import { Badge } from '../ui/Badge';

interface Sections1to9Props {
  stepIndex: number;
  form: UseFormReturn<EarFormValues>;
  stepErrors: Record<string, string>;
  masterData: MasterDataMap;
  readOnly?: boolean;
  generatingRef?: boolean;
  onGenerateRef?: () => void;
  onDocumentUploaded?: (
    fieldKey: keyof EarFormValues['documents'],
    meta: Omit<EarDocumentMetadata, 'id' | 'uploadedAt' | 'fieldKey' | 'uploadedBy'>
  ) => void;
}

export const Sections1to9: React.FC<Sections1to9Props> = ({
  stepIndex,
  form,
  stepErrors,
  masterData,
  readOnly = false,
  generatingRef = false,
  onGenerateRef,
  onDocumentUploaded,
}) => {
  const { register, watch, setValue } = form;
  const values = watch();

  const opinions =
    masterData.opinions && masterData.opinions.length > 0
      ? masterData.opinions
      : ['Unmodified', 'Qualified', 'Adverse', 'Disclaimer'];

  const handleBoolSelect = (
    field:
      | 'materialMisstatements'
      | 'goingConcernIssues'
      | 'accountingRecordsMaintained'
      | 'requiredInfoObtained',
    val: string
  ) => {
    setValue(field, val === 'yes', { shouldDirty: true });
  };

  if (stepIndex === 0) {
    return (
      <div className="glass panel-card reveal">
        <div className="section-head">
          <div className="eyebrow">Section 1 of 9 · Fields 1–9</div>
          <h2>Client Information</h2>
        </div>

        <div className="form-grid">
          <FormField
            label="1. Client Name"
            htmlFor="clientName"
            required
            error={stepErrors.clientName}
          >
            <input
              id="clientName"
              type="text"
              disabled={readOnly}
              placeholder="e.g., Perera Holdings Group"
              {...register('clientName')}
            />
          </FormField>

          <FormField
            label="2. Company Name"
            htmlFor="companyName"
            required
            error={stepErrors.companyName}
          >
            <input
              id="companyName"
              type="text"
              disabled={readOnly}
              placeholder="e.g., Lanka Trading (Pvt) Ltd"
              {...register('companyName')}
            />
          </FormField>

          <FormField
            label="3. Business Registration Number"
            htmlFor="brNumber"
            required
            error={stepErrors.brNumber}
          >
            <input
              id="brNumber"
              type="text"
              disabled={readOnly}
              placeholder="e.g., PV 00123456"
              {...register('brNumber')}
            />
          </FormField>

          <FormField
            label="4. TIN Number"
            htmlFor="tinNumber"
            error={stepErrors.tinNumber}
          >
            <input
              id="tinNumber"
              type="text"
              disabled={readOnly}
              placeholder="Inland Revenue TIN"
              {...register('tinNumber')}
            />
          </FormField>

          <FormField
            label="5. Business Type"
            htmlFor="businessType"
            required
            error={stepErrors.businessType}
          >
            <select id="businessType" disabled={readOnly} {...register('businessType')}>
              <option value="">Select business type...</option>
              {masterData.businessTypes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="7. Contact Person"
            htmlFor="contactPerson"
            error={stepErrors.contactPerson}
          >
            <input
              id="contactPerson"
              type="text"
              disabled={readOnly}
              placeholder="Finance Director / Secretary"
              {...register('contactPerson')}
            />
          </FormField>

          <FormField
            label="8. Contact Number"
            htmlFor="contactNumber"
            error={stepErrors.contactNumber}
          >
            <input
              id="contactNumber"
              type="tel"
              disabled={readOnly}
              placeholder="+94 11 234 5678"
              {...register('contactNumber')}
            />
          </FormField>

          <FormField
            label="9. Email Address"
            htmlFor="email"
            error={stepErrors.email}
          >
            <input
              id="email"
              type="email"
              disabled={readOnly}
              placeholder="finance@company.lk"
              {...register('email')}
            />
          </FormField>

          <FormField
            label="6. Company Address"
            htmlFor="companyAddress"
            error={stepErrors.companyAddress}
          >
            <textarea
              id="companyAddress"
              rows={3}
              disabled={readOnly}
              placeholder="Registered business address in Sri Lanka"
              {...register('companyAddress')}
            />
          </FormField>
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    return (
      <div className="glass panel-card reveal">
        <div className="section-head">
          <div className="eyebrow">Section 2 of 9 · Fields 10–18</div>
          <h2>Audit Information</h2>
        </div>

        <div className="form-grid">
          <FormField
            label="10. EAR Reference Number"
            htmlFor="earRef"
            required
            error={stepErrors.earRef}
            hint="Auto-generated format: EAR-YYYY-####"
          >
            <div className="row">
              <input
                id="earRef"
                type="text"
                readOnly
                disabled={readOnly}
                placeholder="EAR-2026-0001"
                {...register('earRef')}
              />
              {!readOnly && !values.earRef && onGenerateRef ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={generatingRef}
                  onClick={onGenerateRef}
                >
                  <FiRefreshCw aria-hidden="true" />
                  <span>{generatingRef ? 'Generating...' : 'Generate'}</span>
                </button>
              ) : null}
            </div>
          </FormField>

          <FormField
            label="11. Financial Year"
            htmlFor="financialYear"
            required
            error={stepErrors.financialYear}
          >
            <select id="financialYear" disabled={readOnly} {...register('financialYear')}>
              <option value="">Select financial year...</option>
              {masterData.financialYears.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="12. Audit Period From"
            htmlFor="periodFrom"
            required
            error={stepErrors.periodFrom}
          >
            <input id="periodFrom" type="date" disabled={readOnly} {...register('periodFrom')} />
          </FormField>

          <FormField
            label="13. Audit Period To"
            htmlFor="periodTo"
            required
            error={stepErrors.periodTo}
          >
            <input id="periodTo" type="date" disabled={readOnly} {...register('periodTo')} />
          </FormField>

          <FormField
            label="14. Audit Type"
            htmlFor="auditType"
            required
            error={stepErrors.auditType}
          >
            <select id="auditType" disabled={readOnly} {...register('auditType')}>
              <option value="">Select audit type...</option>
              {masterData.auditTypes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="15. Accounting Framework"
            htmlFor="accountingFramework"
            required
            error={stepErrors.accountingFramework}
          >
            <select
              id="accountingFramework"
              disabled={readOnly}
              {...register('accountingFramework')}
            >
              <option value="">Select framework...</option>
              {masterData.frameworks.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="17. Audit Commencement Date"
            htmlFor="commencementDate"
            required
            error={stepErrors.commencementDate}
          >
            <input
              id="commencementDate"
              type="date"
              disabled={readOnly}
              {...register('commencementDate')}
            />
          </FormField>

          <FormField
            label="18. Audit Completion Date"
            htmlFor="completionDate"
            required
            error={stepErrors.completionDate}
          >
            <input
              id="completionDate"
              type="date"
              disabled={readOnly}
              {...register('completionDate')}
            />
          </FormField>

          <FormField
            label="16. Audit Scope"
            htmlFor="auditScope"
            error={stepErrors.auditScope}
          >
            <textarea
              id="auditScope"
              rows={3}
              disabled={readOnly}
              placeholder="Statutory audit scope under Companies Act No. 07 of 2007 (§163) & SLAuS..."
              {...register('auditScope')}
            />
          </FormField>
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    return (
      <div className="glass panel-card reveal">
        <div className="section-head">
          <div className="eyebrow">Section 3 of 9 · Fields 19–24</div>
          <h2>Auditor Information</h2>
          <p className="hint">Auto-filled from the signed-in Firebase auditor profile.</p>
        </div>

        <div className="form-grid">
          <FormField
            label="19. Auditor Name"
            htmlFor="auditorName"
            required
            error={stepErrors.auditorName}
          >
            <input
              id="auditorName"
              type="text"
              disabled={readOnly}
              placeholder="Signing Partner / Engagement Auditor"
              {...register('auditorName')}
            />
          </FormField>

          <FormField
            label="20. CA Sri Lanka Membership No"
            htmlFor="caMembershipNo"
            required
            error={stepErrors.caMembershipNo}
          >
            <input
              id="caMembershipNo"
              type="text"
              disabled={readOnly}
              placeholder="e.g., FCA 4123 / ACA 5678"
              {...register('caMembershipNo')}
            />
          </FormField>

          <FormField
            label="21. Audit Firm Name"
            htmlFor="firmName"
            required
            error={stepErrors.firmName}
          >
            <input
              id="firmName"
              type="text"
              disabled={readOnly}
              placeholder="Chartered Accountants Firm Name"
              {...register('firmName')}
            />
          </FormField>

          <FormField
            label="23. Auditor Contact Number"
            htmlFor="auditorPhone"
            error={stepErrors.auditorPhone}
          >
            <input
              id="auditorPhone"
              type="tel"
              disabled={readOnly}
              placeholder="+94 11 234 5678"
              {...register('auditorPhone')}
            />
          </FormField>

          <FormField
            label="24. Auditor Email"
            htmlFor="auditorEmail"
            error={stepErrors.auditorEmail}
          >
            <input
              id="auditorEmail"
              type="email"
              disabled={readOnly}
              placeholder="auditor@firm.lk"
              {...register('auditorEmail')}
            />
          </FormField>

          <FormField
            label="22. Audit Firm Address"
            htmlFor="firmAddress"
            error={stepErrors.firmAddress}
          >
            <textarea
              id="firmAddress"
              rows={3}
              disabled={readOnly}
              placeholder="Audit firm registered office address"
              {...register('firmAddress')}
            />
          </FormField>
        </div>
      </div>
    );
  }

  if (stepIndex === 3) {
    return (
      <div className="glass panel-card reveal">
        <div className="section-head">
          <div className="eyebrow">Section 4 of 9 · Fields 25–30</div>
          <h2>Financial Information (LKR)</h2>
        </div>

        <div className="calc-strip">
          <span>27. Computed Net Profit / Loss (Revenue − Expenses)</span>
          <strong>{formatLKR(values.netProfit)}</strong>
        </div>
        <div className="calc-strip">
          <span>30. Computed Total Equity (Assets − Liabilities)</span>
          <strong>{formatLKR(values.totalEquity)}</strong>
        </div>

        <div className="form-grid">
          <FormField
            label="25. Total Revenue (LKR)"
            htmlFor="totalRevenue"
            error={stepErrors.totalRevenue}
          >
            <input
              id="totalRevenue"
              type="number"
              step="0.01"
              min="0"
              disabled={readOnly}
              placeholder="0.00"
              {...register('totalRevenue')}
            />
          </FormField>

          <FormField
            label="26. Total Expenses (LKR)"
            htmlFor="totalExpenses"
            error={stepErrors.totalExpenses}
          >
            <input
              id="totalExpenses"
              type="number"
              step="0.01"
              min="0"
              disabled={readOnly}
              placeholder="0.00"
              {...register('totalExpenses')}
            />
          </FormField>

          <FormField
            label="27. Net Profit / Loss (LKR)"
            htmlFor="netProfit"
            hint="Auto-calculated: Field 25 minus Field 26"
          >
            <input
              id="netProfit"
              type="text"
              readOnly
              value={formatLKR(values.netProfit)}
            />
          </FormField>

          <FormField
            label="28. Total Assets (LKR)"
            htmlFor="totalAssets"
            error={stepErrors.totalAssets}
          >
            <input
              id="totalAssets"
              type="number"
              step="0.01"
              min="0"
              disabled={readOnly}
              placeholder="0.00"
              {...register('totalAssets')}
            />
          </FormField>

          <FormField
            label="29. Total Liabilities (LKR)"
            htmlFor="totalLiabilities"
            error={stepErrors.totalLiabilities}
          >
            <input
              id="totalLiabilities"
              type="number"
              step="0.01"
              min="0"
              disabled={readOnly}
              placeholder="0.00"
              {...register('totalLiabilities')}
            />
          </FormField>

          <FormField
            label="30. Total Equity (LKR)"
            htmlFor="totalEquity"
            hint="Auto-calculated: Field 28 minus Field 29"
          >
            <input
              id="totalEquity"
              type="text"
              readOnly
              value={formatLKR(values.totalEquity)}
            />
          </FormField>
        </div>
      </div>
    );
  }

  if (stepIndex === 4) {
    return (
      <div className="glass panel-card reveal">
        <div className="section-head">
          <div className="eyebrow">Section 5 of 9 · Fields 31–36</div>
          <h2>Audit Findings</h2>
        </div>

        <div className="form-grid">
          <FormField
            label="32. Material Misstatements Identified?"
            htmlFor="materialMisstatements"
          >
            <select
              id="materialMisstatements"
              disabled={readOnly}
              value={values.materialMisstatements ? 'yes' : 'no'}
              onChange={(e) => handleBoolSelect('materialMisstatements', e.target.value)}
            >
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </FormField>

          <FormField
            label="35. Going Concern Issues Identified?"
            htmlFor="goingConcernIssues"
          >
            <select
              id="goingConcernIssues"
              disabled={readOnly}
              value={values.goingConcernIssues ? 'yes' : 'no'}
              onChange={(e) => handleBoolSelect('goingConcernIssues', e.target.value)}
            >
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </FormField>

          <FormField
            label="31. Audit Findings"
            htmlFor="auditFindings"
            error={stepErrors.auditFindings}
          >
            <textarea
              id="auditFindings"
              rows={3}
              disabled={readOnly}
              placeholder="Summary of key audit observations and findings"
              {...register('auditFindings')}
            />
          </FormField>

          <FormField
            label="33. Internal Control Weaknesses"
            htmlFor="internalControlWeaknesses"
            error={stepErrors.internalControlWeaknesses}
          >
            <textarea
              id="internalControlWeaknesses"
              rows={3}
              disabled={readOnly}
              placeholder="Significant deficiencies in internal control over financial reporting"
              {...register('internalControlWeaknesses')}
            />
          </FormField>

          <FormField
            label="34. Audit Recommendations"
            htmlFor="auditRecommendations"
            error={stepErrors.auditRecommendations}
          >
            <textarea
              id="auditRecommendations"
              rows={3}
              disabled={readOnly}
              placeholder="Management letter recommendations"
              {...register('auditRecommendations')}
            />
          </FormField>

          <FormField
            label="36. Other Matters"
            htmlFor="otherMatters"
            error={stepErrors.otherMatters}
          >
            <textarea
              id="otherMatters"
              rows={3}
              disabled={readOnly}
              placeholder="Emphasis of matter or other statutory matters"
              {...register('otherMatters')}
            />
          </FormField>
        </div>
      </div>
    );
  }

  if (stepIndex === 5) {
    return (
      <div className="glass panel-card reveal">
        <div className="section-head">
          <div className="eyebrow">Section 6 of 9 · Fields 37–43</div>
          <h2>Auditor&apos;s Opinion (SLAuS 700 Revised &amp; §163)</h2>
        </div>

        <div className="form-grid">
          <FormField
            label="37. Audit Opinion"
            htmlFor="auditOpinion"
            required
            error={stepErrors.auditOpinion}
          >
            <select id="auditOpinion" disabled={readOnly} {...register('auditOpinion')}>
              {opinions.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="43. Auditor's Report Date"
            htmlFor="reportDate"
            required
            error={stepErrors.reportDate}
          >
            <input id="reportDate" type="date" disabled={readOnly} {...register('reportDate')} />
          </FormField>

          <FormField
            label="40. Proper Accounting Records Maintained (§163)?"
            htmlFor="accountingRecordsMaintained"
          >
            <select
              id="accountingRecordsMaintained"
              disabled={readOnly}
              value={values.accountingRecordsMaintained ? 'yes' : 'no'}
              onChange={(e) => handleBoolSelect('accountingRecordsMaintained', e.target.value)}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </FormField>

          <FormField
            label="41. All Required Information & Explanations Obtained?"
            htmlFor="requiredInfoObtained"
          >
            <select
              id="requiredInfoObtained"
              disabled={readOnly}
              value={values.requiredInfoObtained ? 'yes' : 'no'}
              onChange={(e) => handleBoolSelect('requiredInfoObtained', e.target.value)}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </FormField>

          <FormField
            label="38. Basis for Opinion"
            htmlFor="basisForOpinion"
            required
            error={stepErrors.basisForOpinion}
          >
            <textarea
              id="basisForOpinion"
              rows={4}
              disabled={readOnly}
              placeholder="Conducted in accordance with Sri Lanka Auditing Standards (SLAuS)..."
              {...register('basisForOpinion')}
            />
          </FormField>

          <FormField
            label="39. True and Fair View Statement"
            htmlFor="trueAndFairView"
            error={stepErrors.trueAndFairView}
          >
            <textarea
              id="trueAndFairView"
              rows={3}
              disabled={readOnly}
              placeholder="Opinion on whether financial statements give a true and fair view..."
              {...register('trueAndFairView')}
            />
          </FormField>

          <FormField
            label="42. Compliance with Standards & Statutory Requirements"
            htmlFor="complianceWithStandards"
            error={stepErrors.complianceWithStandards}
          >
            <textarea
              id="complianceWithStandards"
              rows={3}
              disabled={readOnly}
              placeholder="Statement of compliance with Companies Act No. 07 of 2007 and SLFRS..."
              {...register('complianceWithStandards')}
            />
          </FormField>
        </div>
      </div>
    );
  }

  if (stepIndex === 6) {
    return (
      <div className="glass panel-card reveal">
        <div className="section-head">
          <div className="eyebrow">Section 7 of 9 · Fields 44–49</div>
          <h2>Document Upload</h2>
          <p className="hint">
            Upload statutory PDF reports and supporting schedules (max 10 MB per file).
          </p>
        </div>

        {stepErrors['documents.finalReport'] ? (
          <div className="err" role="alert">
            {stepErrors['documents.finalReport']}
          </div>
        ) : null}

        <div className="document-grid">
          <UploadCard
            fieldNumber={44}
            title="Final Audit Report"
            accept="application/pdf,.pdf"
            earRef={values.earRef}
            storageFileName="final-report.pdf"
            value={values.documents.finalReport}
            disabled={readOnly}
            onUploaded={(url, meta) => {
              setValue('documents.finalReport', String(url), { shouldDirty: true });
              onDocumentUploaded?.('finalReport', meta);
            }}
            onRemove={() => setValue('documents.finalReport', '', { shouldDirty: true })}
          />

          <UploadCard
            fieldNumber={45}
            title="Audited Financial Statements"
            accept="application/pdf,.pdf"
            earRef={values.earRef}
            storageFileName="financials.pdf"
            value={values.documents.financialStatements}
            disabled={readOnly}
            onUploaded={(url, meta) => {
              setValue('documents.financialStatements', String(url), { shouldDirty: true });
              onDocumentUploaded?.('financialStatements', meta);
            }}
            onRemove={() =>
              setValue('documents.financialStatements', '', { shouldDirty: true })
            }
          />

          <UploadCard
            fieldNumber={46}
            title="Statement of Financial Position"
            accept="application/pdf,.pdf"
            earRef={values.earRef}
            storageFileName="statement-of-financial-position.pdf"
            value={values.documents.statementOfFinancialPosition}
            disabled={readOnly}
            onUploaded={(url, meta) => {
              setValue('documents.statementOfFinancialPosition', String(url), {
                shouldDirty: true,
              });
              onDocumentUploaded?.('statementOfFinancialPosition', meta);
            }}
            onRemove={() =>
              setValue('documents.statementOfFinancialPosition', '', { shouldDirty: true })
            }
          />

          <UploadCard
            fieldNumber={47}
            title="Statement of Comprehensive Income"
            accept="application/pdf,.pdf"
            earRef={values.earRef}
            storageFileName="statement-of-comp-income.pdf"
            value={values.documents.statementOfCompIncome}
            disabled={readOnly}
            onUploaded={(url, meta) => {
              setValue('documents.statementOfCompIncome', String(url), { shouldDirty: true });
              onDocumentUploaded?.('statementOfCompIncome', meta);
            }}
            onRemove={() =>
              setValue('documents.statementOfCompIncome', '', { shouldDirty: true })
            }
          />

          <UploadCard
            fieldNumber={48}
            title="Cash Flow Statement"
            accept="application/pdf,.pdf"
            earRef={values.earRef}
            storageFileName="cash-flow-statement.pdf"
            value={values.documents.cashFlowStatement}
            disabled={readOnly}
            onUploaded={(url, meta) => {
              setValue('documents.cashFlowStatement', String(url), { shouldDirty: true });
              onDocumentUploaded?.('cashFlowStatement', meta);
            }}
            onRemove={() =>
              setValue('documents.cashFlowStatement', '', { shouldDirty: true })
            }
          />

          <UploadCard
            fieldNumber={49}
            title="Supporting Documents"
            accept="application/pdf,.pdf,.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            allowExcel
            multiple
            earRef={values.earRef}
            storageFileName="supporting"
            value={values.documents.supportingDocs || []}
            disabled={readOnly}
            onUploaded={(urls, meta) => {
              setValue(
                'documents.supportingDocs',
                Array.isArray(urls) ? urls : [urls],
                { shouldDirty: true }
              );
              onDocumentUploaded?.('supportingDocs', meta);
            }}
            onRemove={(urlToRemove) => {
              const current = values.documents.supportingDocs || [];
              setValue(
                'documents.supportingDocs',
                current.filter((u) => u !== urlToRemove),
                { shouldDirty: true }
              );
            }}
          />
        </div>
      </div>
    );
  }

  if (stepIndex === 7) {
    return (
      <div className="glass panel-card reveal">
        <div className="section-head">
          <div className="eyebrow">Section 8 of 9 · Fields 50–52</div>
          <h2>Auditor Declaration &amp; Signature</h2>
          <p className="hint">
            Declaration confirmation and saved signature are mandatory before submitting the EAR.
          </p>
        </div>

        <div className="form-narrow">
          <div className="field-check">
            <input
              id="declaration"
              type="checkbox"
              disabled={readOnly}
              checked={Boolean(values.declaration)}
              onChange={(e) =>
                setValue('declaration', e.target.checked, { shouldDirty: true })
              }
            />
            <label htmlFor="declaration">
              50. I confirm that this External Audit Report has been prepared in accordance with the
              Companies Act No. 07 of 2007 (Section 163) and Sri Lanka Auditing Standards (SLAuS 700
              Revised), and that all disclosures and figures are true and verified.
            </label>
          </div>
          {stepErrors.declaration ? (
            <div className="err" role="alert">
              {stepErrors.declaration}
            </div>
          ) : null}

          <SignaturePad
            earRef={values.earRef}
            value={values.signatureUrl}
            disabled={readOnly}
            error={stepErrors.signatureUrl}
            onChange={(url) => setValue('signatureUrl', url, { shouldDirty: true })}
          />

          <FormField
            label="52. Declaration Date"
            htmlFor="declarationDate"
            required
            error={stepErrors.declarationDate}
          >
            <input
              id="declarationDate"
              type="date"
              disabled={readOnly}
              {...register('declarationDate')}
            />
          </FormField>
        </div>
      </div>
    );
  }

  // Section 9 – System Details (Fields 53–56, readonly)
  return (
    <div className="glass panel-card reveal">
      <div className="section-head">
        <div className="eyebrow">Section 9 of 9 · Fields 53–56 (Read-Only)</div>
        <h2>System Details &amp; Final Submission</h2>
      </div>

      <div className="form-grid">
        <FormField label="53. Created By" htmlFor="createdBy">
          <input id="createdBy" type="text" readOnly value={values.createdBy || 'Current User'} />
        </FormField>

        <FormField label="54. Created Date" htmlFor="createdAt">
          <input
            id="createdAt"
            type="text"
            readOnly
            value={values.createdAt || 'Auto-generated on save'}
          />
        </FormField>

        <FormField label="55. Updated Date" htmlFor="updatedAt">
          <input
            id="updatedAt"
            type="text"
            readOnly
            value={values.updatedAt || 'Auto-updated on save'}
          />
        </FormField>

        <div className="field">
          <label>56. Submission Status</label>
          <div className="row">
            <Badge status={values.status} />
          </div>
        </div>
      </div>

      <div className="report-disclaimer">
        Prepared in accordance with Companies Act No. 07 of 2007 (Section 163) and SLAuS 700
        (Revised). Submission requires Section 8 declaration and saved auditor signature.
      </div>
    </div>
  );
};
