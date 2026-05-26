import React, { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";

export default function ChequeUpload({
  file,
  preview,
  processing,
  useAgents,
  onFileSelect,
  onClear,
  onProcess,
  onAgentToggle,
}) {
  const onDrop = useCallback(
    (acceptedFiles, rejectedFiles) => {
      if (rejectedFiles?.length > 0) {
        toast.error("Please upload a valid image (JPEG, PNG, TIFF, BMP) under 10MB");
        return;
      }
      if (acceptedFiles[0]) onFileSelect(acceptedFiles[0]);
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpeg", ".jpg"],
      "image/png": [".png"],
      "image/tiff": [".tiff", ".tif"],
      "image/bmp": [".bmp"],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    disabled: processing,
  });

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
      <h2 className="text-base font-semibold text-gray-900 mb-4">Upload Cheque</h2>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          processing
            ? "opacity-60 cursor-not-allowed"
            : isDragActive
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 hover:border-blue-400 hover:bg-slate-50"
        }`}
      >
        <input {...getInputProps()} />
        {preview ? (
          <div>
            <img
              src={preview}
              alt="Cheque preview"
              className="max-h-48 mx-auto rounded-lg object-contain mb-3 border border-gray-100"
            />
            <p className="text-sm text-gray-700 font-medium">{file?.name}</p>
            <p className="text-xs text-gray-400 mt-1">
              {file?.size ? `${(file.size / 1024).toFixed(1)} KB` : ""}
            </p>
          </div>
        ) : (
          <div>
            <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <svg className="w-7 h-7 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-700">
              {isDragActive ? "Drop the cheque here" : "Drag & drop or click to upload"}
            </p>
            <p className="text-xs text-gray-400 mt-1">JPEG, PNG, TIFF, BMP — max 10MB</p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 mt-4 p-3 bg-purple-50 rounded-lg border border-purple-100">
        <input
          type="checkbox"
          id="agent-mode"
          checked={useAgents}
          onChange={(e) => onAgentToggle(e.target.checked)}
          disabled={processing}
          className="w-4 h-4 text-purple-600 rounded"
        />
        <label htmlFor="agent-mode" className="text-sm cursor-pointer">
          <span className="font-medium text-purple-800">Agent mode</span>
          <span className="text-purple-600 block text-xs">OCR + balance + decision agents</span>
        </label>
      </div>

      <div className="flex gap-3 mt-4">
        <button
          type="button"
          onClick={onProcess}
          disabled={!file || processing}
          className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl font-medium text-sm hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {processing ? (
            <>
              <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              Processing…
            </>
          ) : (
            "Process Cheque"
          )}
        </button>
        {file && (
          <button
            type="button"
            onClick={onClear}
            disabled={processing}
            className="px-4 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
