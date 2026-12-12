import { useContext, useEffect, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import { EarContext, EarContextValue } from '../context/EarContext';
import { EarDocumentMetadata, EarReport } from '../types/ear';

export function useEar(): EarContextValue {
  const ctx = useContext(EarContext);
  if (!ctx) {
    throw new Error('useEar must be used within an EarProvider');
  }
  return ctx;
}

export function useEarReport(reportId?: string) {
  const ear = useEar();
  const [report, setReport] = useState<EarReport | null>(null);
  const [documentsMeta, setDocumentsMeta] = useState<EarDocumentMetadata[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(reportId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reportId) {
      setReport(null);
      setDocumentsMeta([]);
      setLoading(false);
      return;
    }

    if (!isFirebaseConfigured) {
      const localMatch = ear.reports.find((r) => r.id === reportId) || null;
      setReport(localMatch);
      setError(localMatch ? null : 'External Audit Report not found.');
      setDocumentsMeta([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const docRef = doc(db, 'ear_reports', reportId);
    const unsubReport = onSnapshot(
      docRef,
      (snap) => {
        if (!snap.exists()) {
          setReport(null);
          setError('External Audit Report not found.');
        } else {
          setReport({
            id: snap.id,
            ...(snap.data() as Omit<EarReport, 'id'>),
          });
          setError(null);
        }
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const docsQuery = query(
      collection(db, 'ear_reports', reportId, 'documents'),
      orderBy('uploadedAt', 'desc')
    );
    const unsubDocs = onSnapshot(
      docsQuery,
      (snap) => {
        setDocumentsMeta(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<EarDocumentMetadata, 'id'>),
          }))
        );
      },
      () => {
        setDocumentsMeta([]);
      }
    );

    return () => {
      unsubReport();
      unsubDocs();
    };
  }, [reportId, ear.reports]);

  return {
    ...ear,
    report,
    documentsMeta,
    reportLoading: loading,
    reportError: error,
  };
}
