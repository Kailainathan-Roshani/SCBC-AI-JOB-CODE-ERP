import { CTR_DOCUMENT_STATUS } from '../constants';

export function filterApplications(
  applications = [],
  { searchTerm = '', statusFilter = 'all', docFilter = 'all', paymentFilter = 'all' } = {}
) {
  const query = String(searchTerm || '').trim().toLowerCase();

  return applications.filter((app) => {
    if (statusFilter && statusFilter !== 'all' && app.status !== statusFilter) {
      return false;
    }

    if (docFilter && docFilter !== 'all') {
      const docStatus = app.documentSummary?.status || CTR_DOCUMENT_STATUS.PENDING;
      if (docFilter === CTR_DOCUMENT_STATUS.PENDING && docStatus === CTR_DOCUMENT_STATUS.COMPLETE) {
        return false;
      }
      if (docFilter === CTR_DOCUMENT_STATUS.COMPLETE && docStatus !== CTR_DOCUMENT_STATUS.COMPLETE) {
        return false;
      }
    }

    if (paymentFilter && paymentFilter !== 'all' && app.payment?.status !== paymentFilter) {
      return false;
    }

    if (!query) return true;

    const haystacks = [
      app.referenceNumber,
      app.company?.name,
      app.company?.registrationNumber,
      app.company?.contactPersonName,
      app.corporateTin?.tinNumber,
      app.ramisTracking?.ramisReference,
      ...(Array.isArray(app.directors) ? app.directors.map((d) => d.fullName) : []),
      ...(Array.isArray(app.directors) ? app.directors.map((d) => d.nicOrPassport) : []),
    ];

    return haystacks.some((val) => String(val || '').toLowerCase().includes(query));
  });
}
