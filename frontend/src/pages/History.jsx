import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { chequeAPI, getApiError } from "../services/api";
import HistoryTable from "../components/HistoryTable";
import toast from "react-hot-toast";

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
      setCheques(data.data || []);
      setPagination(data.pagination || {});
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory(page, filter);
  }, [page, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cheque History</h1>
          <p className="text-gray-500 text-sm mt-1">
            {pagination.total ?? 0} cheques processed
          </p>
        </div>

        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All decisions</option>
          <option value="PAY">Approved (PAY)</option>
          <option value="NO_PAY">Rejected (NO_PAY)</option>
          <option value="MANUAL_REVIEW">Manual Review</option>
          <option value="PENDING">Pending</option>
        </select>
      </div>

      <HistoryTable
        cheques={cheques}
        loading={loading}
        pagination={pagination}
        page={page}
        onPageChange={setPage}
        onViewCheque={(id) => navigate(`/cheques/${id}`)}
      />
    </div>
  );
}
