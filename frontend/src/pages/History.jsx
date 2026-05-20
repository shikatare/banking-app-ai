import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { chequeAPI } from "../services/api";
import toast from "react-hot-toast";

const DECISION_COLORS = {
  PAY: "bg-green-100 text-green-800",
  NO_PAY: "bg-red-100 text-red-800",
  PENDING: "bg-gray-100 text-gray-600",
  MANUAL_REVIEW: "bg-yellow-100 text-yellow-800",
};

export default function History() {
  const [cheques, setCheques] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const navigate = useNavigate();

  const fetchHistory = async (p = 1, decision = "") => {
    setLoading(true);
    try {
      const params = { page: p, limit: 10 };
      if (decision) params.decision = decision;
      const { data } = await chequeAPI.getHistory(params);
      setCheques(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory(page, filter);
  }, [page, filter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Cheque History</h1>
          <p className="text-gray-500 text-sm mt-1">{pagination.total || 0} cheques processed</p>
        </div>

        {/* Filter */}
        <select
          value={filter}
          onChange={(e) => { setFilter(e.target.value); setPage(1); }}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All decisions</option>
          <option value="PAY">Approved</option>
          <option value="NO_PAY">Rejected</option>
          <option value="MANUAL_REVIEW">Manual Review</option>
          <option value="PENDING">Pending</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : cheques.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 text-sm">No cheques found</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Cheque</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Decision</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Confidence</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {cheques.map((cheque) => (
                <tr key={cheque._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-gray-900 font-mono">
                      {cheque._id.slice(-8).toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {cheque.imageName || "cheque.jpg"}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-gray-900">
                      {cheque.extractedData?.amount
                        ? `₹${cheque.extractedData.amount.toLocaleString("en-IN")}`
                        : "—"}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${DECISION_COLORS[cheque.decision] || ""}`}>
                      {cheque.decision === "PAY" ? "Approved" : cheque.decision === "NO_PAY" ? "Rejected" : cheque.decision}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {new Date(cheque.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit", month: "short", year: "numeric",
                    })}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 rounded-full h-1.5 max-w-16">
                        <div
                          className={`h-1.5 rounded-full ${(cheque.ocrConfidence || 0) > 0.7 ? "bg-green-500" : "bg-yellow-500"}`}
                          style={{ width: `${(cheque.ocrConfidence || 0) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500">{((cheque.ocrConfidence || 0) * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => navigate(`/cheques/${cheque._id}`)}
                      className="text-xs text-blue-600 hover:underline font-medium"
                    >
                      View →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.pages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page === pagination.pages}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}