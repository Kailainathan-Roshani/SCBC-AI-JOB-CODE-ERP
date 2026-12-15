
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";

import Layout from "../components/Layout.jsx";
import { db } from "../firebase.js";
import Step8Review from "./steps/Step8Review.jsx";

import {
  getLocalRegistration,
  isFirebaseConfigured,
  setLastRegistrationId,
  withTimeout,
} from "../utils/firestoreSync.js";

export default function Review() {
  const { id } = useParams();

  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (id) {
      setLastRegistrationId(id);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      setLoading(true);
      setError("");
      setRecord(null);

      if (!id) {
        setError("Registration ID is missing.");
        setLoading(false);
        return;
      }

      const localRecord = getLocalRegistration(id);

      // Local-only registration
      if (!isFirebaseConfigured() || id.startsWith("local-")) {
        if (!cancelled) {
          if (localRecord) {
            setRecord({ ...localRecord, id });
          } else {
            setError("Registration record not found.");
          }

          setLoading(false);
        }

        return;
      }

      // Firebase registration
      try {
        if (!db) {
          throw new Error("Firebase database is not available.");
        }

        const snap = await withTimeout(
          getDoc(doc(db, "registrations", id)),
          15000,
          "Firestore loading timed out. Please check your internet connection."
        );

        if (cancelled) return;

        if (snap.exists()) {
          setRecord({
            id: snap.id,
            ...snap.data(),
          });
        } else if (localRecord) {
          setRecord({
            ...localRecord,
            id,
          });
        } else {
          setError("Registration record not found.");
        }
      } catch (err) {
        console.error("Review record loading failed:", err);

        if (cancelled) return;

        // Use local data if Firebase loading fails.
        if (localRecord) {
          setRecord({
            ...localRecord,
            id,
          });
        } else {
          setError(
            err?.message ||
              "Failed to load registration. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRecord();

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <Layout activeItem="review">
      <div className="page-heading">
        <div>
          <h2>Review &amp; Submit</h2>

          <p className="muted">
            Reference: {record?.refNo || id || "—"}
          </p>
        </div>

        <Link to={`/register/${id}`} className="btn">
          Edit Registration
        </Link>
      </div>

      {loading ? (
        <div className="glass">
          <p className="muted">
            Loading application summary...
          </p>
        </div>
      ) : error ? (
        <div className="notice">
          {error}
        </div>
      ) : record ? (
        <Step8Review
          registrationId={id}
          refNo={record.refNo || id}
          formData={record.formData || {}}
          documents={record.documents || {}}
          documentNames={record.documentNames || {}}
          documentMeta={record.documentMeta || {}}
        />
      ) : (
        <div className="notice">
          Registration record not found.
        </div>
      )}
    </Layout>
  );
}
