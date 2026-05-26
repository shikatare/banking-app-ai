import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { chequeAPI, getApiError, uploadsUrl } from "../services/api";
import toast from "react-hot-toast";

const STEP_LABELS = {
  OCR: "OCR Extraction",
  VALIDATION: "Field Validation",
  ACCOUNT_LOOKUP: "Account Lookup",
  DECISION: "Decision Engine",
  LIEN_PLACEMENT: "Lien Placement",
  AGENT_PIPELINE: "Agentic Pipeline",
};

export default function ChequeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [cheque, setCheque] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    chequeAPI
      .getById(id)
      .then(({ data }) => setCheque(data.data))
      .catch(() => {
        toast.error("Cheque not found");
        navigate("/history");
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!cheque) return null;

  const isPay = cheque.decision === "PAY";

  return (
    <div className="space-y-6 max-w-4xl">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900"
      >
        ← Back
      </button>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-gray-400 font-mono mb-1">{cheque._id}</p>
            <h1 className="text-xl font-semibold text-gray-900">{cheque.imageName || "Cheque"}</h1>
            <p className="text-sm text-gray-500 mt-1">
              Processed{" "}
              {new Date(cheque.processedAt || cheque.createdAt).toLocaleString("en-IN")}
            </p>
          </div>
          <span
            className={`px-4 py-2 rounded-full text-sm font-bold ${
              isPay ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
            }`}
          >
            {cheque.decision}
          </span>
        </div>

        <div className="mt-4 p-3 bg-gray-50 rounded-xl">
          <p className="text-xs font-medium text-gray-500 mb-1">Reason</p>
          <p className="text-sm text-gray-800">{cheque.decisionReason || "—"}</p>
          {cheque.decisionCode && (
            <p className="text-xs font-mono text-gray-400 mt-1">{cheque.decisionCode}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Extracted Fields</h2>
          <div className="space-y-3">
            {cheque.extractedData
              ? Object.entries(cheque.extractedData)
                  .filter(([, v]) => v != null && v !== "")
                  .map(([key, val]) => (
                    <div
                      key={key}
                      className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
                    >
                      <span className="text-xs text-gray-500 capitalize">
                        {key.replace(/([A-Z])/g, " $1").trim()}
                      </span>
                      <span className="text-xs font-medium text-gray-900 font-mono text-right max-w-[200px] truncate">
                        {key === "amount" ? `₹${Number(val).toLocaleString("en-IN")}` : String(val)}
                      </span>
                    </div>
                  ))
              : (
                <p className="text-sm text-gray-400">No data extracted</p>
              )}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
            <span className="text-xs text-gray-500">OCR Confidence</span>
            <span className="text-sm font-semibold">
              {((cheque.ocrConfidence || 0) * 100).toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Processing Steps</h2>
          <div className="space-y-3">
            {(cheque.processingSteps || []).length === 0 ? (
              <p className="text-sm text-gray-400">No steps recorded</p>
            ) : (
              (cheque.processingSteps || []).map((step, i) => (
                <div key={i} className="flex gap-3">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                      step.status === "success" ? "bg-green-100" : "bg-red-100"
                    }`}
                  >
                    {step.status === "success" ? "✓" : "✕"}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-800">
                      {STEP_LABELS[step.step] || step.step}
                    </p>
                    {step.error && <p className="text-xs text-red-500">{step.error}</p>}
                    {step.durationMs != null && (
                      <p className="text-xs text-gray-400">{step.durationMs}ms</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {cheque.imageUrl && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Cheque Image</h2>
          <img
            src={uploadsUrl(cheque.imageUrl)}
            alt="Cheque"
            className="max-w-full max-h-96 rounded-lg border border-gray-200 object-contain mx-auto"
          />
        </div>
      )}
    </div>
  );
}
