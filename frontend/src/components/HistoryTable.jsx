import React from "react";
import { uploadsUrl } from "../services/api";

const DECISION_COLORS = {
  PAY: "bg-green-100 text-green-800",
  NO_PAY: "bg-red-100 text-red-800",
  PENDING: "bg-gray-100 text-gray-600",
  MANUAL_REVIEW: "bg-yellow-100 text-yellow-800",
};

const DECISION_LABELS = {
  PAY: "Approved",
  NO_PAY: "Rejected",
  MANUAL_REVIEW: "Review",
  PENDING: "Pending",
};

export default function HistoryTable({
  cheques,
  loading,
  pagination,
  page,
  onPageChange,
  onViewCheque,
}) {
  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!cheques?.length) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 text-center py-20">
        <p className="text-gray-400 text-sm">No cheques found</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead>
            <tr className="bg-slate-50 border-b border-gray-200">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Image</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Payee</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Amount</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Decision</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Date</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Confidence</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {cheques.map((cheque) => (
              <tr key={cheque._id} className="hover:bg-slate-50/80 transition-colors">
                <td className="px-4 py-3">
                  <div className="w-16 h-10 rounded-lg border border-gray-200 overflow-hidden bg-gray-50 flex items-center justify-center">
                    {cheque.imageUrl ? (
                      <img
                        src={uploadsUrl(cheque.imageUrl)}
                        alt=""
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                    ) : (
                      <span className="text-[10px] text-gray-400">N/A</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="text-sm text-gray-900 truncate max-w-[140px]">
                    {cheque.extractedData?.payeeName || "—"}
                  </p>
                  <p className="text-xs text-gray-400 font-mono mt-0.5">
                    {cheque.extractedData?.chequeNumber || cheque.imageName || ""}
                  </p>
                </td>
                <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                  {cheque.extractedData?.amount != null
                    ? `₹${Number(cheque.extractedData.amount).toLocaleString("en-IN")}`
                    : "—"}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                      DECISION_COLORS[cheque.decision] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {DECISION_LABELS[cheque.decision] || cheque.decision}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {cheque.extractedData?.date ||
                    new Date(cheque.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 min-w-[80px]">
                    <div className="flex-1 bg-gray-100 rounded-full h-1.5 max-w-14">
                      <div
                        className={`h-1.5 rounded-full ${
                          (cheque.ocrConfidence || 0) >= 0.7 ? "bg-green-500" : "bg-amber-500"
                        }`}
                        style={{ width: `${Math.min(100, (cheque.ocrConfidence || 0) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500">
                      {((cheque.ocrConfidence || 0) * 100).toFixed(0)}%
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onViewCheque(cheque._id)}
                    className="text-xs text-blue-600 hover:underline font-semibold"
                  >
                    View →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination?.pages > 1 && (
        <div className="flex items-center justify-between px-4 py-4 border-t border-gray-200 bg-slate-50/50">
          <p className="text-sm text-gray-500">
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-white bg-white"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(pagination.pages, page + 1))}
              disabled={page >= pagination.pages}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-white bg-white"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
