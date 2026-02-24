import React, { useEffect, useMemo, useState } from 'react';
import Layout from '../components/layout/Layout';
import { resultsAPI, studentDocumentsAPI } from '../utils/api';
import { Plus, RefreshCw, Upload, XCircle, CheckCircle, Trash2, File, Download } from 'lucide-react';

// Popular Grade 12 subjects (NSC + IEB)
const SUBJECT_OPTIONS = [
  'English Home Language',
  'English First Additional Language',
  'Afrikaans Home Language',
  'Afrikaans First Additional Language',
  'Xitsonga',
  'isiZulu',
  'isiXhosa',
  'Sepedi',
  'Setswana',
  'Sesotho',
  'Siswati',
  'Tshivenda',
  'isiNdebele',
  'Mathematics',
  'Mathematical Literacy',
  'Life Orientation',
  'Physical Sciences',
  'Life Sciences',
  'Agricultural Sciences',
  'Accounting',
  'Business Studies',
  'Economics',
  'Geography',
  'History',
  'Religion Studies',
  'Information Technology',
  'Computer Applications Technology',
  'Engineering Graphics and Design',
  'Technical Mathematics',
  'Technical Sciences',
  'Dramatic Arts',
  'Music',
  'Visual Arts',
  'Hospitality Studies',
  'Tourism',
  'Consumer Studies',
  'Advanced Programme Mathematics',
];

export default function Results() {
  const [savedResults, setSavedResults] = useState([]);
  const [subject, setSubject] = useState('');
  const [mark, setMark] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(null);
  const [message, setMessage] = useState(null);
  const [uploadedDocuments, setUploadedDocuments] = useState([]);

  const fetchResults = async () => {
    try {
      const res = await resultsAPI.getResults();
      const list = res?.data?.results ?? res?.data ?? [];
      setSavedResults(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error("fetchResults failed:", e);
      setSavedResults([]);
    }
  };

  const fetchDocuments = async () => {
    try {
      const res = await studentDocumentsAPI.getMyDocuments();
      const docs = res?.data?.documents ?? [];
      setUploadedDocuments(Array.isArray(docs) ? docs : []);
    } catch (e) {
      console.error("fetchDocuments failed:", e);
      setUploadedDocuments([]);
    }
  };

  const getMatricDocument = () => {
    return uploadedDocuments.find((doc) => {
      const t = String(doc.DocumentType ?? doc.documentType ?? '').toUpperCase();
      return t === 'MATRIC_CERTIFICATE';
    });
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await fetchResults();
      await fetchDocuments();
      setLoading(false);
    })();
  }, []);

  const savedSorted = useMemo(() => {
    const list = Array.isArray(savedResults) ? savedResults : [];
    return [...list].sort((a, b) => {
      const sa = String(a.Subject ?? a.subject ?? '').toLowerCase();
      const sb = String(b.Subject ?? b.subject ?? '').toLowerCase();
      return sa.localeCompare(sb);
    });
  }, [savedResults]);

  const subjectAlreadySaved = (subj) => {
    const s = (subj || '').trim().toLowerCase();
    return savedResults.some((r) => String(r.Subject ?? r.subject ?? '').trim().toLowerCase() === s);
  };

  const handleAdd = async () => {
    setMessage(null);
    const cleanSubject = String(subject || '').trim();
    const cleanMark = Number(mark);

    if (!cleanSubject) {
      setMessage({ type: 'error', text: 'Please select a subject.' });
      return;
    }
    if (Number.isNaN(cleanMark) || cleanMark < 0 || cleanMark > 100) {
      setMessage({ type: 'error', text: 'Mark must be between 0 and 100.' });
      return;
    }
    if (subjectAlreadySaved(cleanSubject)) {
      setMessage({ type: 'error', text: 'That subject is already saved.' });
      return;
    }

    try {
      setAdding(true);
      await resultsAPI.addResult({ subject: cleanSubject, mark: cleanMark });
      setMessage({ type: 'success', text: 'Saved' });
      setSubject('');
      setMark('');
      await fetchResults();
    } catch (e) {
      console.error("save result failed:", e);
      setMessage({ type: 'error', text: e?.response?.data?.message || 'Failed to save result.' });
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (r) => {
    setMessage(null);
    const id = r.ResultID ?? r.id ?? r.resultId ?? r._id;
    if (!id) return;

    if (!window.confirm('Delete this subject?')) return;

    try {
      await resultsAPI.deleteResult(id);
      setMessage({ type: 'success', text: 'Deleted' });
      await fetchResults();
    } catch (e) {
      console.error("delete failed:", e);
      setMessage({ type: 'error', text: e?.response?.data?.message || 'Failed to delete.' });
    }
  };

  const handleUploadMatric = async (file) => {
    if (!file) return;

    // 5MB max
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'File size must be less than 5MB.' });
      return;
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage({ type: 'error', text: 'Only PDF, JPG, PNG, DOC, and DOCX files are allowed.' });
      return;
    }

    try {
      setUploadingDoc('MATRIC_CERTIFICATE');
      setMessage(null);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentType', 'MATRIC_CERTIFICATE');

      const res = await studentDocumentsAPI.uploadMyDocument(formData);

      if (res.data?.success) {
        setMessage({ type: 'success', text: `"${file.name}" uploaded successfully!` });
        await fetchDocuments();
      } else {
        setMessage({ type: 'error', text: res.data?.message || 'Upload failed.' });
      }
    } catch (e) {
      console.error("upload failed:", e);
      setMessage({ type: 'error', text: e?.response?.data?.message || 'Failed to upload. Please try again.' });
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleDownloadMatric = () => {
    const doc = getMatricDocument();
    if (!doc) return;

    const filePath = doc.FilePath ?? doc.filePath ?? '';
    if (!filePath) return;

    // backend serves /uploads/<filename or path>
    const url = `http://localhost:5000/uploads/${filePath}`;
    window.open(url, '_blank');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-ZA', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes) => {
    const n = Number(bytes || 0);
    if (n < 1024) return n + ' bytes';
    if (n < 1024 * 1024) return (n / 1024).toFixed(2) + ' KB';
    return (n / (1024 * 1024)).toFixed(2) + ' MB';
  };

  if (loading) {
    return (
      <Layout userType="student">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-600"></div>
        </div>
      </Layout>
    );
  }

  const matricDoc = getMatricDocument();

  return (
    <Layout userType="student">
      <div className="space-y-6">
        {message && (
          <div
            className={`px-4 py-3 rounded-lg border flex items-center gap-2 ${
              message.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            <span>{message.text}</span>
          </div>
        )}

        {/* RESULTS CARD */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-slate-800">Grade 12 Results</h2>
            <button
              onClick={async () => {
                await fetchResults();
                await fetchDocuments();
              }}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-5 h-5 text-slate-700" />
            </button>
          </div>

          {/* ADD FORM */}
          <div className="flex flex-col md:flex-row md:items-end gap-3 max-w-3xl">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 bg-white"
              >
                <option value="">Select a subject…</option>
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full md:w-48">
              <label className="block text-sm font-medium text-slate-700 mb-1">Mark (%)</label>
              <input
                value={mark}
                onChange={(e) => setMark(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                placeholder="e.g. 75"
                inputMode="numeric"
              />
            </div>

            {/* ✅ NAVY + VISIBLE */}
            <button
              type="button"
              onClick={handleAdd}
              disabled={adding}
              className="md:w-32 px-4 py-2 rounded-lg flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#334e68', color: 'white' }}
            >
              <Plus className="w-4 h-4 mr-2" />
              {adding ? 'Adding…' : 'Add'}
            </button>
          </div>

          {/* SAVED RESULTS TABLE */}
          <div className="mt-8">
            <h3 className="text-lg font-semibold text-slate-800 mb-3">Saved Results</h3>

            {savedSorted.length === 0 ? (
              <div className="border border-slate-200 rounded-lg p-6 text-slate-600">
                No results saved yet. Add your subjects above.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">#</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">Subject</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">Mark (%)</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {savedSorted.map((r, idx) => {
                      const id = r.ResultID ?? r.id ?? r.resultId ?? r._id;
                      const s = r.Subject ?? r.subject ?? '';
                      const m = r.Mark ?? r.mark ?? '';
                      return (
                        <tr key={String(id)} className="hover:bg-slate-50">
                          <td className="px-4 py-3 text-slate-700">{idx + 1}</td>
                          <td className="px-4 py-3 text-slate-900 font-medium">{s}</td>
                          <td className="px-4 py-3 text-slate-700">{m}%</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleDelete(r)}
                              className="inline-flex items-center text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* MATRIC UPLOAD */}
        <div className="bg-white rounded-xl shadow-sm border border-navy-100 p-6">
          <h2 className="text-lg font-semibold text-navy-800 mb-6">Matric Certificate</h2>

          <div className="border border-navy-100 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-medium text-navy-800">Matric Certificate / Statement of Results</div>
                <div className="text-sm text-navy-600">
                  Upload your final certificate or statement of results
                </div>
              </div>

              {matricDoc ? (
                <div className="flex items-center gap-2">
                  <File className="w-4 h-4 text-green-600" />
                  <span className="text-xs text-green-700 bg-green-50 px-2 py-1 rounded">Uploaded</span>
                </div>
              ) : (
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Required</span>
              )}
            </div>

            {matricDoc && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-navy-800 text-sm">
                      Matric Certificate
                    </div>
                    <div className="text-xs text-navy-500 mt-1">
                      Uploaded: {formatDate(matricDoc.UploadedAt)} • File: {matricDoc.FilePath} • Size: {formatFileSize(matricDoc.FileSize)}
                    </div>
                  </div>
                  {matricDoc.FilePath && (
                    <button
                      onClick={handleDownloadMatric}
                      className="inline-flex items-center px-3 py-2 rounded-lg border border-navy-200 hover:bg-navy-50 text-navy-700 text-sm"
                    >
                      <Download className="w-4 h-4 mr-1" />
                      View
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <input
                type="file"
                id="matric-upload"
                className="hidden"
                onChange={(e) => handleUploadMatric(e.target.files?.[0])}
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              />

              <label
                htmlFor="matric-upload"
                className="inline-flex items-center justify-center w-full px-4 py-3 bg-gray-100 border border-navy-200 text-navy-700 rounded-lg hover:bg-gray-200 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 mr-2" />
                {uploadingDoc ? "Uploading..." : matricDoc ? "Replace File" : "Choose File to Upload"}
              </label>
            </div>

            <p className="text-xs text-navy-500 mt-3">
              Accepted: PDF, JPG, PNG, DOC, DOCX (Max 5MB)
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
