import React, { useEffect, useState } from 'react';
import { Mic, CheckCircle2, XCircle, Search } from 'lucide-react';
import api from '../../api/client';
import { formatDateTime } from '../../utils/formatPrice';
import AdminLayout from '../../components/layout/AdminLayout';

export default function VoiceAnalytics() {
  const [logs, setLogs] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [search, setSearch] = useState('');
  const [matchedFilter, setMatchedFilter] = useState('all');

  useEffect(() => {
    const t = setTimeout(() => {
      api
        .get('/logs', {
          params: {
            search,
            matched: matchedFilter === 'all' ? undefined : matchedFilter,
          },
        })
        .then((r) => {
          setLogs(r.data.logs || []);
          setAnalytics(r.data.analytics || {});
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [search, matchedFilter]);

  return (
    <AdminLayout
      title="Voice NLP Transcripts & Analytics"
      subtitle="Monitor speech recognition accuracy and spot unmatched phrases to add aliases"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-200">
            <p className="text-xs font-bold text-gray-500 uppercase">Total Utterances</p>
            <p className="text-2xl font-black text-gray-900 mt-1">{analytics.totalLogs ?? 0}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-gray-200">
            <p className="text-xs font-bold text-gray-500 uppercase">Matched</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{analytics.matchedLogs ?? 0}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-gray-200">
            <p className="text-xs font-bold text-gray-500 uppercase">Unmatched</p>
            <p className="text-2xl font-black text-red-600 mt-1">{analytics.unmatchedLogs ?? 0}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-gray-200">
            <p className="text-xs font-bold text-gray-500 uppercase">Match Rate</p>
            <p className="text-2xl font-black text-orange-600 mt-1">{analytics.matchRate ?? 0}%</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search spoken text..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-300 bg-white text-sm"
            />
          </div>
          <div className="flex gap-2">
            {[
              { id: 'all', label: 'All' },
              { id: 'true', label: 'Matched' },
              { id: 'false', label: 'Unmatched' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setMatchedFilter(f.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                  matchedFilter === f.id ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Spoken Transcript</th>
                <th className="px-4 py-3 text-left">Lang</th>
                <th className="px-4 py-3 text-left">Command</th>
                <th className="px-4 py-3 text-left">Matched Product</th>
                <th className="px-4 py-3 text-center">Confidence</th>
                <th className="px-4 py-3 text-left">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                    <Mic className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    No voice transcripts logged yet. Use Voice POS to generate logs.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-gray-900">“{l.rawText}”</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{l.language}</td>
                    <td className="px-4 py-3 text-xs font-bold uppercase text-gray-600">{l.commandType}</td>
                    <td className="px-4 py-3">
                      {l.matched ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {l.product?.name || 'Command'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-600 font-semibold text-xs">
                          <XCircle className="w-3.5 h-3.5" />
                          Unmatched
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center text-xs font-bold">
                      {Math.round((l.confidence || 0) * 100)}%
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDateTime(l.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
