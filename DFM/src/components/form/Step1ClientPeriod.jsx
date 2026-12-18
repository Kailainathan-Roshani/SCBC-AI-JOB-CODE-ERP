export default function Step1ClientPeriod({ data, errors = {}, onChange, disabled = false }) {
  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div>
          <h6 className="mb-0 fw-semibold text-white">
            Step 1 — Client &amp; Monitoring Period Details
          </h6>
          <div className="small text-secondary">
            Enter the client identification details and monitoring period dates.
          </div>
        </div>
      </div>

      <div className="scbc-panel-body">
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label htmlFor="dfm-clientName" className="form-label">
              Client / Company Name <span className="text-danger">*</span>
            </label>
            <input
              id="dfm-clientName"
              type="text"
              className={`form-control ${errors.clientName ? 'is-invalid' : ''}`}
              placeholder="Enter registered client or company name"
              value={data.clientName}
              onChange={(e) => onChange('clientName', e.target.value)}
              disabled={disabled}
              autoComplete="organization"
            />
            {errors.clientName && (
              <div className="invalid-feedback">{errors.clientName}</div>
            )}
          </div>

          <div className="col-12 col-md-3">
            <label htmlFor="dfm-brPvNumber" className="form-label">
              BR / PV Number
            </label>
            <input
              id="dfm-brPvNumber"
              type="text"
              className={`form-control ${errors.brPvNumber ? 'is-invalid' : ''}`}
              placeholder="Optional reference"
              value={data.brPvNumber}
              onChange={(e) => onChange('brPvNumber', e.target.value)}
              disabled={disabled}
            />
            {errors.brPvNumber && (
              <div className="invalid-feedback">{errors.brPvNumber}</div>
            )}
          </div>

          <div className="col-12 col-md-3">
            <label htmlFor="dfm-tinNumber" className="form-label">
              TIN Number
            </label>
            <input
              id="dfm-tinNumber"
              type="text"
              className={`form-control ${errors.tinNumber ? 'is-invalid' : ''}`}
              placeholder="Optional reference"
              value={data.tinNumber}
              onChange={(e) => onChange('tinNumber', e.target.value)}
              disabled={disabled}
            />
            {errors.tinNumber && (
              <div className="invalid-feedback">{errors.tinNumber}</div>
            )}
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="dfm-startDate" className="form-label">
              Monitoring Period Start Date <span className="text-danger">*</span>
            </label>
            <input
              id="dfm-startDate"
              type="date"
              className={`form-control ${errors.monitoringStartDate ? 'is-invalid' : ''}`}
              value={data.monitoringStartDate}
              onChange={(e) => onChange('monitoringStartDate', e.target.value)}
              disabled={disabled}
            />
            {errors.monitoringStartDate && (
              <div className="invalid-feedback">{errors.monitoringStartDate}</div>
            )}
          </div>

          <div className="col-12 col-md-6">
            <label htmlFor="dfm-endDate" className="form-label">
              Monitoring Period End Date <span className="text-danger">*</span>
            </label>
            <input
              id="dfm-endDate"
              type="date"
              min={data.monitoringStartDate || undefined}
              className={`form-control ${errors.monitoringEndDate ? 'is-invalid' : ''}`}
              value={data.monitoringEndDate}
              onChange={(e) => onChange('monitoringEndDate', e.target.value)}
              disabled={disabled}
            />
            {errors.monitoringEndDate && (
              <div className="invalid-feedback">{errors.monitoringEndDate}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
