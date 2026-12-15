import { useState, useMemo } from 'react';
import { Bell, CheckCheck, CalendarClock, Plus, MailOpen, AlertTriangle } from 'lucide-react';
import { COLLECTIONS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import { updateRecord, deleteRecord, pushNotification } from '../../services/firebase/firestoreHelpers';
import { confirmDelete } from '../../utils/confirmDialog';
import { formatDateTime, formatDate } from '../../utils/formatters';
import { validateFields } from '../../utils/validators';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/modals/Modal';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormField';

const NOTIFICATION_TYPES = [
  'New Application',
  'Approval',
  'Rejection',
  'Payment',
  'Expiry Reminder',
  'Document Request',
];

export default function NotificationsPage() {
  const { addToast, activeOperator, systemSettings } = useApp();
  const { data: notifications, loading } = useCollection(COLLECTIONS.NOTIFICATIONS);
  const { data: guarantees } = useCollection(COLLECTIONS.GUARANTEES);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    type: 'Expiry Reminder',
    severity: 'info',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);

  const actor = activeOperator?.fullName || 'System Operator';

  const summaryItems = useMemo(() => {
    const unread = notifications.filter((n) => !n.isRead).length;
    const expiry = notifications.filter((n) => n.type === 'Expiry Reminder').length;
    const approvals = notifications.filter((n) => n.type === 'Approval').length;
    return [
      { label: 'Total Alerts', value: notifications.length, icon: Bell },
      { label: 'Unread Notifications', value: unread, icon: AlertTriangle, color: '#FBBF24' },
      { label: 'Expiry Reminders', value: expiry, icon: CalendarClock, color: 'var(--gold)' },
      { label: 'Approval Alerts', value: approvals, icon: CheckCheck, color: 'var(--emerald)' },
    ];
  }, [notifications]);

  const handleMarkRead = async (row) => {
    try {
      await updateRecord(COLLECTIONS.NOTIFICATIONS, row.id, { isRead: !row.isRead }, actor);
    } catch (err) {
      addToast(err.message || 'Failed to update notification.', 'error', 'Error');
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    if (!unread.length) return;
    try {
      await Promise.all(
        unread.map((n) => updateRecord(COLLECTIONS.NOTIFICATIONS, n.id, { isRead: true }, actor))
      );
      addToast(`Marked ${unread.length} notifications as read.`, 'success', 'All Caught Up');
    } catch (err) {
      addToast(err.message || 'Batch update failed.', 'error', 'Error');
    }
  };

  const handleScanExpiringGuarantees = async () => {
    setScanning(true);
    try {
      const leadDays = Number(systemSettings.expiryReminderDays || 30);
      const now = new Date();
      const threshold = new Date();
      threshold.setDate(now.getDate() + leadDays);

      const candidates = guarantees.filter((g) => {
        if (!g.expiryDate || g.status === 'Cancelled') return false;
        const exp = new Date(g.expiryDate);
        return !Number.isNaN(exp.getTime()) && exp <= threshold;
      });

      if (candidates.length === 0) {
        addToast(`No guarantees expiring within the next ${leadDays} days.`, 'success', 'Scan Complete');
        return;
      }

      let createdCount = 0;
      for (const g of candidates) {
        const expDate = new Date(g.expiryDate);
        const isAlreadyExpired = expDate < now;
        await pushNotification({
          title: isAlreadyExpired ? 'Expired Guarantee Alert' : 'Guarantee Expiry Reminder',
          message: `Guarantee ${g.guaranteeNo} (${g.customerName}) ${
            isAlreadyExpired ? 'expired on' : 'expires on'
          } ${formatDate(g.expiryDate)}.`,
          type: 'Expiry Reminder',
          severity: isAlreadyExpired ? 'error' : 'warning',
          relatedModule: 'guarantees',
          relatedId: g.id,
        });
        createdCount += 1;
      }

      addToast(`Generated ${createdCount} expiry reminder notification(s).`, 'warning', 'Expiry Scan Complete');
    } catch (err) {
      addToast(err.message || 'Expiry scan failed.', 'error', 'Error');
    } finally {
      setScanning(false);
    }
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    const validation = validateFields(form, {
      title: { required: true },
      type: { required: true, dropdown: true, options: NOTIFICATION_TYPES },
      message: { required: true },
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSaving(true);
    try {
      await pushNotification({
        title: form.title,
        type: form.type,
        severity: form.severity,
        message: form.message,
        relatedModule: 'notifications',
      });
      addToast('Notification dispatched to Cloud Firestore.', 'success', 'Notification Created');
      setFormOpen(false);
      setForm({ title: '', type: 'Expiry Reminder', severity: 'info', message: '' });
    } catch (err) {
      addToast(err.message || 'Failed to create notification.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = await confirmDelete(`notification "${row.title}"`);
    if (!ok) return;
    try {
      await deleteRecord(COLLECTIONS.NOTIFICATIONS, row.id, row.title, actor);
      addToast('Notification removed.', 'success', 'Deleted');
    } catch (err) {
      addToast(err.message || 'Delete failed.', 'error', 'Error');
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Notification',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, opacity: row.isRead ? 0.72 : 1 }}>{row.title}</div>
          <small>{row.message}</small>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Category',
      sortable: true,
      render: (row) => <StatusBadge status={row.type} variant="gold" />,
    },
    {
      key: 'isRead',
      header: 'State',
      sortable: true,
      render: (row) => (
        <StatusBadge status={row.isRead ? 'Read' : 'Unread'} variant={row.isRead ? 'muted' : 'cyan'} />
      ),
    },
    {
      key: 'createdAt',
      header: 'Timestamp',
      sortable: true,
      render: (row) => <span className="mono">{formatDateTime(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Operations', 'Notification Management']}
        title="Notification & Alert Center"
        subtitle="Real-time alerts for new applications, approvals, rejections, payments, document requests, and guarantee expiries."
        count={notifications.length}
        actions={
          <>
            <button
              type="button"
              className="btn"
              onClick={handleScanExpiringGuarantees}
              disabled={scanning}
            >
              <CalendarClock size={16} />
              <span>{scanning ? 'Scanning...' : 'Scan Expiring Guarantees'}</span>
            </button>
            <button type="button" className="btn" onClick={handleMarkAllRead}>
              <CheckCheck size={16} />
              <span>Mark All Read</span>
            </button>
            <button type="button" className="btn btn-gold" onClick={() => setFormOpen(true)}>
              <Plus size={16} />
              <span>New Alert</span>
            </button>
          </>
        }
      />

      <SummaryStrip items={summaryItems} />

      <DataTable
        data={notifications}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search notifications by title, message, type..."
        searchKeys={['title', 'message', 'type']}
        filters={[
          { key: 'type', label: 'Types', options: NOTIFICATION_TYPES },
          {
            key: 'isRead',
            label: 'Read Status',
            options: [
              { value: 'false', label: 'Unread' },
              { value: 'true', label: 'Read' },
            ],
            match: (row, val) => String(Boolean(row.isRead)) === val,
          },
        ]}
        onDelete={handleDelete}
        renderRowActions={(row) => (
          <button
            type="button"
            className="ctfg-icon-action"
            title={row.isRead ? 'Mark Unread' : 'Mark Read'}
            onClick={() => handleMarkRead(row)}
          >
            <MailOpen size={14} />
          </button>
        )}
        emptyIcon={Bell}
        emptyTitle="No Notifications Yet"
        emptyDescription="System notifications trigger automatically on application submissions, verifications, payments, and guarantee expiry scans."
        emptyActionLabel="Create Alert"
        onEmptyAction={() => setFormOpen(true)}
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        feature="Notification"
        title="Dispatch Operational Notification"
        subtitle="Create a notification alert stored in Cloud Firestore."
        size="sm"
      >
        <form onSubmit={handleCreateManual}>
          <InputField
            label="Notification Title"
            required
            value={form.title}
            onChange={(val) => setForm((p) => ({ ...p, title: val }))}
            error={errors.title}
          />
          <SelectField
            label="Notification Category"
            required
            value={form.type}
            onChange={(val) => setForm((p) => ({ ...p, type: val }))}
            options={NOTIFICATION_TYPES}
            error={errors.type}
          />
          <TextareaField
            label="Notification Message"
            required
            value={form.message}
            onChange={(val) => setForm((p) => ({ ...p, message: val }))}
            error={errors.message}
          />

          <div className="ctfg-form-actions">
            <button type="button" className="btn" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Sending...' : 'Send Notification'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
