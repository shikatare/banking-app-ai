import React from "react";

export default function ResultCard({ result, onViewDetails }) {
  const isPay = result.decision === "PAY";
  const isManual = result.decision === "MANUAL_REVIEW";
  const isPending = result.decision === "PENDING";

  const decisionConfig = {
    PAY: { bg: "bg-green-50", border: "border-green-200", text: "text-green-800", badge: "bg-green-100 text-green-800", label: "APPROVED" },
    NO_PAY: { bg: "bg-red-50", border: "border-red-200", text: "text-red-800", badge: "bg-red-100 text-red-800", label: "REJECTED" },
    MANUAL_REVIEW: { bg: "bg-yellow-50", border: "border-yellow-200", text: "text-yellow-800", badge: "bg-yellow-100 text-yellow-800", label: "MANUAL REVIEW" },
    PENDING: { bg: "bg-gray-50", border: "border-gray-200", text: "text-gray-800", badge: "bg-gray-100 text-gray-800", label: "PENDING" },
  };

  const config = decisionConfig[result.decision] || decisionConfig.PENDING;

  return (
    <div className={`rounded-2xl border ${config.border} ${config.bg} p-6 space-y-4`}>
      {/* Decision header */}
      <div className="flex items-center justify-between">
        <div>
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${config.badge} mb-2`}>
            <div className={`w-2 h-2 rounded-full ${isPay ? "bg-green-500" : isManual ? "bg-yellow-500" : "bg-red-500"}`} />
            {config.label}
          </div>
          <h3 className={`text-lg font-semibold ${config.text}`}>
            {isPay ? "Cheque Approved" : isManual ? "Manual Review Required" : "Cheque Rejected"}
          </h3>
        </div>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${isPay ? "bg-green-100" : isManual ? "bg-yellow-100" : "bg-red-100"}`}>
          {isPay ? (
            <svg className="w-7 h-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
        </div>
      </div>

      {/* Reason */}
      <div className="bg-white bg-opacity-60 rounded-xl p-3">
        <p className="text-xs font-medium text-gray-500 mb-1">Reason</p>
        <p className="text-sm text-gray-800">{result.reason}</p>
      </div>

      {/* Extracted data */}
      {result.extractedData && (
        <div className="bg-white bg-opacity-60 rounded-xl p-3">
          <p className="text-xs font-medium text-gray-500 mb-2">Extracted Fields</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Account No.", result.extractedData.accountNumber],
              ["Amount", result.extractedData.amount ? `₹${result.extractedData.amount?.toLocaleString("en-IN")}` : null],
              ["Date", result.extractedData.date],
              ["Payee", result.extractedData.payeeName],
              ["Cheque No.", result.extractedData.chequeNumber],
              ["IFSC", result.extractedData.ifscCode],
            ]
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs text-gray-400">{label}</p>
                  <p className="text-xs font-medium text-gray-800 font-mono">{value}</p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Confidence + timing */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>OCR Confidence: <strong>{((result.ocrConfidence || 0) * 100).toFixed(1)}%</strong></span>
        <span>{result.totalMs ? `${result.totalMs}ms` : ""}</span>
      </div>

      {/* View details button */}
      <button
        onClick={onViewDetails}
        className="w-full py-2 border border-gray-300 rounded-xl text-sm text-gray-700 hover:bg-white transition-colors font-medium"
      >
        View Full Audit Trail →
      </button>
    </div>
  );
}