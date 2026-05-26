import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { chequeAPI, getApiError } from "../services/api";
import { useAuth } from "../context/AuthContext";
import ChequeUpload from "../components/ChequeUpload";
import ResultCard from "../components/ResultCard";

export default function Dashboard() {
  const { user, account, refreshMe } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [useAgents, setUseAgents] = useState(false);
  const [stats, setStats] = useState([]);
  const navigate = useNavigate();

  const loadStats = async () => {
    try {
      const { data } = await chequeAPI.getStats();
      setStats(data.data || []);
    } catch {
      /* non-blocking */
    }
  };

  useEffect(() => {
    loadStats();
  }, [result]);

  const handleFileSelect = (f) => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
  };

  const handleClear = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setResult(null);
  };

  const handleProcess = async () => {
    if (!file) {
      toast.error("Please upload a cheque image first");
      return;
    }

    setProcessing(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);
    if (account?._id) {
      formData.append("accountId", account._id);
    }

    try {
      const { data } = await chequeAPI.process(formData, useAgents);
      setResult(data);
      await refreshMe();
      await loadStats();
      toast.success(data.decision === "PAY" ? "Cheque approved!" : "Processing complete");
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setProcessing(false);
    }
  };

  const payCount = stats.find((s) => s._id === "PAY")?.count || 0;
  const noPayCount = stats.find((s) => s._id === "NO_PAY")?.count || 0;
  const totalProcessedAmount = stats.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
  const availableBalance =
    account?.availableBalance ??
    (account?.availableBalancePaise != null ? account.availableBalancePaise / 100 : null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, {user?.name?.split(" ")[0] || "User"}
        </h1>
        <p className="text-gray-500 text-sm mt-1">Upload a cheque to process</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Available Balance"
          value={
            availableBalance != null
              ? `₹${Number(availableBalance).toLocaleString("en-IN")}`
              : "—"
          }
          accent="blue"
        />
        <StatCard label="Total PAY" value={payCount} accent="green" />
        <StatCard label="Total NO_PAY" value={noPayCount} accent="red" />
        <StatCard
          label="Processed Amount"
          value={`₹${Number(totalProcessedAmount).toLocaleString("en-IN")}`}
          accent="indigo"
        />
        <StatCard
          label="Total Cheques"
          value={stats.reduce((sum, s) => sum + (s.count || 0), 0)}
          accent="gray"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChequeUpload
          file={file}
          preview={preview}
          processing={processing}
          useAgents={useAgents}
          onFileSelect={handleFileSelect}
          onClear={handleClear}
          onProcess={handleProcess}
          onAgentToggle={setUseAgents}
        />

        <div>
          {processing && (
            <div className="bg-white rounded-2xl border border-gray-200 p-8 flex flex-col items-center justify-center min-h-[320px] shadow-sm">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4" />
              <p className="text-gray-700 font-medium">Processing cheque…</p>
              <p className="text-gray-400 text-sm mt-1">OCR → Verify → Decide → Lien</p>
            </div>
          )}

          {result && !processing && (
            <ResultCard
              result={result}
              imagePreview={preview}
              onViewDetails={() => navigate(`/cheques/${result.chequeId}`)}
            />
          )}

          {!result && !processing && (
            <div className="bg-white rounded-2xl border border-gray-200 p-8 flex flex-col items-center justify-center min-h-[320px] text-center shadow-sm">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="text-gray-500 text-sm">Upload and process a cheque to see results here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  const accents = {
    blue: "text-blue-700",
    green: "text-green-700",
    red: "text-red-700",
    indigo: "text-indigo-700",
    gray: "text-gray-800",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
      <p className={`text-xl font-bold mt-1 ${accents[accent] || accents.gray}`}>{value}</p>
    </div>
  );
}
