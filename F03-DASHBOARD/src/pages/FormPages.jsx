import { Link, useParams } from 'react-router-dom';
import { useApplications } from '../services/ApplicationsContext';
import { EmptyState, ErrorState, Spinner } from '../components/ui';
import ApplicationForm from './ApplicationForm';

export function NewApplication() {
  return <ApplicationForm key="new" />;
}

export function EditApplication() {
  const { id } = useParams();
  const { all, loading, error } = useApplications();
  if (loading) return <Spinner label="Loading application…" />;
  if (error) return <ErrorState error={error} />;
  const app = all.find((a) => a.id === id);
  if (!app || app.deleted) {
    return <EmptyState title="Application not found">It may have been deleted. <Link to="/records">Back to records</Link></EmptyState>;
  }
  // key: the form copies the record once; later live updates do not overwrite what staff are typing
  return <ApplicationForm key={app.id} initial={app} />;
}
