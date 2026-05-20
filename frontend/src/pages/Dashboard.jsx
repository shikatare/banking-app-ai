import React, { useState, useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { chequeAPI, accountAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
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

  useEffect(() => {
    chequeAPI.getStats().then(({ data }) => setStats(data.data)).catch(() => {});
  }, [result]);

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      toast.error("Please upload a valid image file (JPEG, PNG, TIFF)");
      return;
    }
    const f = acceptedFiles[0];
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpeg", ".jpg", ".png", ".tiff", ".bmp"] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const handleProcess = async () => {
    if (!file) return toast.error("Please upload a cheque image first");
    if (!account) return toast.error("No bank account found");

    setProcessing(true);
    setResult(null);

    const formData = new FormData();
    formData.append("chequeImage", file);
    formData.append("accountId", account._id);

    try {
      const { data } = await chequeAPI.process(formData, useAgents);
      setResult(data);
      await refreshMe(); // Refresh balance
      toast.success(data.decision === "PAY" ? "Cheque approved!" : "Cheque rejected");
    } catch (err) {
      const message = err.response?.data?.message || "Processing failed. Check if AI service is running.";
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  };

  const clearUpload = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
  };

  // Stats breakdown
  const totalCheques = stats.reduce((sum, s) => sum + s.count, 0);
  const payCount = stats.find((s) => s._id === "PAY")?.count || 0;
  const noPayCount = stats.find((s) => s._id === "NO_PAY")?.count || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Welcome, {user?.name?.split(" ")[0]}
        </h1>
        <p className="text-gray-500 text-sm mt-1">Upload a cheque image to process it</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Available Balance" value={`₹${((account?.availableBalancePaise || 0) / 100).toLocaleString("en-IN")}`} color="blue" />
        <StatCard label="Total Processed" value={totalCheques} color="gray" />
        <StatCard label="Approved" value={payCount} color="green" />
        <StatCard label="Rejected" value={noPayCount} color="red" />
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Upload Cheque</h2>

          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
            }`}
          >
            <input {...getInputProps()} />
            {preview ? (
              <div>
                <img src={preview} alt="Cheque preview" className="max-h-40 mx-auto rounded-lg object-contain mb-2" />
                <p className="text-sm text-gray-600">{file?.name}</p>
                <p className="text-xs text-gray-400">{(file?.size / 1024).toFixed(1)} KB</p>
              </div>
            ) : (
              <div>
                <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-gray-700">
                  {isDragActive ? "Drop the cheque here" : "Drag & drop or click to upload"}
                </p>
                <p className="text-xs text-gray-400 mt-1">JPEG, PNG, TIFF up to 10MB</p>
              </div>
            )}
          </div>

          {/* Agent mode toggle */}
          <div className="flex items-center gap-3 mt-4 p-3 bg-purple-50 rounded-lg border border-purple-100">
            <input
              type="checkbox"
              id="agent-mode"
              checked={useAgents}
              onChange={(e) => setUseAgents(e.target.checked)}
              className="w-4 h-4 text-purple-600 rounded"
            />
            <label htmlFor="agent-mode" className="text-sm cursor-pointer">
              <span className="font-medium text-purple-800">Use Agentic AI</span>
              <span className="text-purple-600 block text-xs">CrewAI multi-agent pipeline (Phase 2)</span>
            </label>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 mt-4">
            <button
              onClick={handleProcess}
              disabled={!file || processing}
              className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl font-medium text-sm hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {processing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  Processing...
                </>
              ) : (
                "Process Cheque"
              )}
            </button>
            {file && (
              <button
                onClick={clearUpload}
                className="px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Result section */}
        <div>
          {processing && (
            <div className="bg-white rounded-2xl border border-gray-200 p-8 flex flex-col items-center justify-center h-full min-h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4" />
              <p className="text-gray-600 font-medium">Processing cheque...</p>
              <p className="text-gray-400 text-sm mt-1">OCR → Verify → Decide</p>
              <div className="mt-4 space-y-2 w-full max-w-xs">
                <ProcessStep label="Extracting data (OCR)" done={false} active={true} />
                <ProcessStep label="Verifying account balance" done={false} active={false} />
                <ProcessStep label="Making decision" done={false} active={false} />
              </div>
            </div>
          )}

          {result && !processing && (
            <ResultCard result={result} onViewDetails={() => navigate(`/cheques/${result.chequeId}`)} />
          )}

          {!result && !processing && (
            <div className="bg-white rounded-2xl border border-gray-200 p-8 flex flex-col items-center justify-center h-full min-h-64 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-gray-400 text-sm">Upload and process a cheque to see the result here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
    red: "bg-red-50 text-red-700",
    gray: "bg-gray-50 text-gray-700",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-xl font-semibold ${colors[color] || ""}`}>{value}</p>
    </div>
  );
}

function ProcessStep({ label, done, active }) {
  return (
    <div className={`flex items-center gap-2 text-xs ${active ? "text-blue-600" : "text-gray-400"}`}>
      <div className={`w-3 h-3 rounded-full flex-shrink-0 ${done ? "bg-green-500" : active ? "bg-blue-500 animate-pulse" : "bg-gray-200"}`} />
      {label}
    </div>
  );
}