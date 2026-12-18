import { useEffect, useState } from 'react';
import { formatDfmError, isFirebaseConfigured, isPermissionDeniedError } from '../firebase/firebaseConfig.js';
import { subscribeRecordHistory } from '../services/dfmActivityService.js';
import { subscribeDfmRecord, subscribeDfmTransactions } from '../services/dfmService.js';

export function useDfmRecord(recordId) {
  const [record, setRecord] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(Boolean(recordId && isFirebaseConfigured));
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (!recordId || !isFirebaseConfigured) {
      setRecord(null);
      setTransactions([]);
      setHistory([]);
      setLoading(false);
      setError(null);
      setPermissionDenied(false);
      return undefined;
    }

    let recordResolved = false;
    let txResolved = false;
    setLoading(true);
    setError(null);
    setPermissionDenied(false);

    const markReady = () => {
      if (recordResolved && txResolved) setLoading(false);
    };

    const unsubRecord = subscribeDfmRecord(
      recordId,
      (data) => {
        setRecord(data);
        recordResolved = true;
        markReady();
      },
      (err) => {
        setPermissionDenied(isPermissionDeniedError(err));
        setError(formatDfmError(err));
        recordResolved = true;
        setLoading(false);
      }
    );

    const unsubTx = subscribeDfmTransactions(
      recordId,
      (rows) => {
        setTransactions(rows);
        txResolved = true;
        markReady();
      },
      (err) => {
        setPermissionDenied(isPermissionDeniedError(err));
        setError(formatDfmError(err));
        txResolved = true;
        setLoading(false);
      }
    );

    const unsubHistory = subscribeRecordHistory(
      recordId,
      (entries) => setHistory(entries),
      () => setHistory([])
    );

    return () => {
      if (typeof unsubRecord === 'function') unsubRecord();
      if (typeof unsubTx === 'function') unsubTx();
      if (typeof unsubHistory === 'function') unsubHistory();
    };
  }, [recordId]);

  return { record, transactions, history, loading, error, permissionDenied };
}
