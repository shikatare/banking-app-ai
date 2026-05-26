import React from "react";

const STEP_LABELS = {
  OCR: "OCR Extraction",
  VALIDATION: "Field Validation",
  ACCOUNT_LOOKUP: "Account Lookup",
  DECISION: "Decision Engine",
  LIEN_PLACEMENT: "Lien Placement",
  AGENT_PIPELINE: "Agentic Pipeline",
  AGENT_OCR: "Agent: OCR",
  AGENT_BALANCE: "Agent: Balance",
  AGENT_DECISION: "Agent: Decision",
};

export default function ResultCard({ result, imagePreview, onViewDetails }) {
  const isPay = result.decision === "PAY";
  const isManual = result.decision === "MANUAL_REVIEW";

  const decisionConfig = {
    PAY: {
      bg: "bg-green-50",
      border: "border-green-200",
      text: "text-green-800",
      badge: "bg-green-100 text-green-800",
      label: "PAY",
      title: "Cheque Approved",
    },
    NO_PAY: {
      bg: "bg-red-50",
      border: "border-red-200",
      text: "text-red-800",
      badge: "bg-red-100 text-red-800",
      label: "NO_PAY",
      title: "Cheque Rejected",
    },
    MANUAL_REVIEW: {
      bg: "bg-yellow-50",
      border: "border-yellow-200",
      text: "text-yellow-800",
      badge: "bg-yellow-100 text-yellow-800",
      label: "MANUAL REVIEW",
      title: "Manual Review Required",
    },
    PENDING: {
      bg: "bg-gray-50",
      border: "border-gray-200",
      text: "text-gray-800",
      badge: "bg-gray-100 text-gray-800",
      label: "PENDING",
      title: "Processing Pending",
    },
  };

  const config = decisionConfig[result.decision] || decisionConfig.PENDING;
  const steps = result.processingSteps || [];

  return (
    <div className={`rounded-2xl border ${config.border} ${config.bg} p-6 space-y-4 shadow-sm`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${config.badge}`}>
            {config.label}
          </span>
          <h3 className={`text-lg font-semibold mt-2 ${config.text}`}>{config.title}</h3>
          {result.decisionCode && (
            <p className="text-xs font-mono text-gray-500 mt-1">{result.decisionCode}</p>
          )}
        </div>
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isPay ? "bg-green-100" : isManual ? "bg-yellow-100" : "bg-red-100"
          }`}
        >
          {isPay ? (
            <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
        </div>
      </div>

      {imagePreview && (
        <img
          src={imagePreview}
          alt="Processed cheque"
          className="w-full max-h-36 object-contain rounded-lg border border-white/80 bg-white"
        />
      )}

      <div className="bg-white/70 rounded-xl p-3">
        <p className="text-xs font-medium text-gray-500 mb-1">Reason</p>
        <p className="text-sm text-gray-800">{result.reason || result.decisionReason || "—"}</p>
      </div>

      {result.extractedData && (
        <div className="bg-white/70 rounded-xl p-3">
          <p className="text-xs font-medium text-gray-500 mb-2">OCR Extracted Fields</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              ["Account", result.extractedData.accountNumber],
              ["Amount", result.extractedData.amount != null ? `₹${Number(result.extractedData.amount).toLocaleString("en-IN")}` : null],
              ["Date", result.extractedData.date],
              ["Payee", result.extractedData.payeeName],
              ["Cheque #", result.extractedData.chequeNumber],
              ["IFSC", result.extractedData.ifscCode],
            ]
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <div key={label}>
                  <p className="text-gray-400">{label}</p>
                  <p className="font-medium text-gray-800 font-mono truncate">{value}</p>
                </div>
              ))}
          </div>
        </div>
      )}

      {steps.length > 0 && (
        <div className="bg-white/70 rounded-xl p-3">
          <p className="text-xs font-medium text-gray-500 mb-2">Processing Steps</p>
          <ul className="space-y-1.5">
            {steps.map((step, i) => (
              <li key={i} className="flex items-center gap-2 text-xs">
                <span
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    step.status === "success" ? "bg-green-500" : step.status === "failed" ? "bg-red-500" : "bg-gray-300"
                  }`}
                />
                <span className="text-gray-700">{STEP_LABELS[step.step] || step.step}</span>
                <span className={`ml-auto ${step.status === "success" ? "text-green-600" : "text-red-600"}`}>
                  {step.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-gray-600">
        <span>
          Confidence: <strong>{((result.ocrConfidence || 0) * 100).toFixed(1)}%</strong>
        </span>
        {result.totalMs != null && <span>{result.totalMs}ms</span>}
      </div>

      {result.lienId && (
        <p className="text-xs text-gray-500 font-mono">Lien: {String(result.lienId).slice(-8)}</p>
      )}

      {onViewDetails && result.chequeId && (
        <button
          type="button"
          onClick={onViewDetails}
          className="w-full py-2.5 border border-gray-300 rounded-xl text-sm text-gray-700 hover:bg-white transition-colors font-medium"
        >
          View full audit trail →
        </button>
      )}
    </div>
  );
}
