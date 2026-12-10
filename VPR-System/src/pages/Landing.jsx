import { Link } from 'react-router-dom';
import { FiArrowRight, FiCheckCircle, FiClipboard, FiFileText, FiPrinter } from 'react-icons/fi';

export default function Landing() {
  return (
    <div className="container">
      <section className="hero2">
        <div>
          <div className="eyebrow">Visa Purpose Report Portal</div>
          <h1>
            Structured Visa Purpose <span>Assessment &amp; Reports</span>
          </h1>
          <p className="lead">
            Complete the 11-section Visa Purpose Report intake directly without account
            registration, upload supporting documents to Firebase Storage, and generate
            embassy-ready printable VPR assessments.
          </p>

          <div className="trust">
            <span>Direct Access</span>
            <span>11 Structured Sections</span>
            <span>Print-Ready PDF Reports</span>
          </div>

          <div className="actions">
            <Link to="/form" className="btn btn-gold">
              <span>Start VPR Form</span>
              <FiArrowRight />
            </Link>
            <Link to="/review" className="btn">
              <FiClipboard />
              <span>Employee Review</span>
            </Link>
          </div>
        </div>

        <div className="preview">
          <div className="glass">
            <div className="row between" style={{ marginBottom: '.8rem' }}>
              <span className="tag">Workflow Pipeline</span>
              <span className="badge gold">VPR-2026</span>
            </div>

            <div className="pv-row">
              <span className="dot done" />
              <div>
                <strong>1. Applicant &amp; Visa Profile</strong>
                <div>
                  <small className="muted">Personal, passport, destination &amp; auto-calculated duration</small>
                </div>
              </div>
            </div>

            <div className="pv-row">
              <span className="dot done" />
              <div>
                <strong>2. Employment, Business &amp; Financial</strong>
                <div>
                  <small className="muted">Conditional business/sponsor logic &amp; annual income totals</small>
                </div>
              </div>
            </div>

            <div className="pv-row">
              <span className="dot now" />
              <div>
                <strong>3. Document Upload &amp; Declaration</strong>
                <div>
                  <small className="muted">Firebase Storage attachments &amp; atomic VPR reference code</small>
                </div>
              </div>
            </div>

            <div className="pv-row">
              <span className="dot" />
              <div>
                <strong>4. Employee Review &amp; Printable VPR</strong>
                <div>
                  <small className="muted">Assessment remarks, audit log &amp; browser PDF print</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-head">
          <div className="eyebrow">How It Works</div>
          <h2>From Client Intake to Verified Visa Purpose Report</h2>
          <p className="muted">
            Streamlined end-to-end processing backed by Cloud Firestore and Firebase Storage.
          </p>
        </div>

        <div className="grid g3">
          <div className="glass">
            <div className="step-no">1</div>
            <h3>
              <FiFileText style={{ verticalAlign: 'middle', marginRight: '.4rem' }} />
              Submit 11-Section VPR
            </h3>
            <p className="muted">
              Fill personal, visa, employment, financial, family, and asset declarations with
              live validation and automatic calculations.
            </p>
          </div>

          <div className="glass">
            <div className="step-no">2</div>
            <h3>
              <FiCheckCircle style={{ verticalAlign: 'middle', marginRight: '.4rem' }} />
              Employee Verification
            </h3>
            <p className="muted">
              Reviewers inspect every submitted section and uploaded document, record remarks,
              and update the application status with audit logging.
            </p>
          </div>

          <div className="glass">
            <div className="step-no">3</div>
            <h3>
              <FiPrinter style={{ verticalAlign: 'middle', marginRight: '.4rem' }} />
              Print / Save Official PDF
            </h3>
            <p className="muted">
              Generate the formatted Visa Purpose Report sheet with signatures and export it
              cleanly via browser print-to-PDF.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
