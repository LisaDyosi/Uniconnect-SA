import React, { useEffect, useMemo, useState } from 'react';
import Layout from '../../components/layout/Layout';
import { Search, RefreshCw, Mail, Filter } from 'lucide-react';
import { adminAPI } from '../../utils/api';

const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const [page, setPage] = useState(1);
  const limit = 10;

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await adminAPI.getMessages({
        page,
        limit,
        search: search.trim() || undefined,
        status: status === 'all' ? undefined : status,
      });

      const data = res?.data;
      const list = data?.messages ?? data ?? [];
      const count = data?.total ?? (Array.isArray(list) ? list.length : 0);

      setMessages(Array.isArray(list) ? list : []);
      setTotal(Number(count) || 0);
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || 'Failed to load messages. (Check backend route /admin/messages)');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  const totalPages = useMemo(() => {
    if (!total) return 1;
    return Math.max(1, Math.ceil(total / limit));
  }, [total]);

  return (
    <Layout userType="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-navy-800">Messages</h1>
            <p className="text-navy-600 mt-1">{total ? `${total} message(s)` : `${messages.length} message(s)`}</p>
          </div>

          <button
            onClick={fetchMessages}
            className="px-4 py-2 border border-navy-200 text-navy-700 rounded-lg hover:bg-navy-50 flex items-center"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-navy-100">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-navy-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search messages..."
                className="w-full pl-10 pr-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
              />
            </div>

            <div>
              <select
                value={status}
                onChange={(e) => { setPage(1); setStatus(e.target.value); }}
                className="w-full px-4 py-2 border border-navy-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500"
              >
                <option value="all">All</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </select>
            </div>

            <button
              onClick={() => { setPage(1); fetchMessages(); }}
              className="px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700 flex items-center justify-center"
            >
              <Filter className="w-4 h-4 mr-2" />
              Apply
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-navy-100 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center min-h-[300px]">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-600"></div>
            </div>
          ) : error ? (
            <div className="p-6">
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>
              <button onClick={fetchMessages} className="px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700">
                Retry
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="p-10 text-center">
              <Mail className="w-12 h-12 text-navy-300 mx-auto mb-3" />
              <p className="text-navy-700 font-medium">No messages found</p>
              <p className="text-navy-600 text-sm mt-1">Try changing filters.</p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-navy-100">
                {messages.map((m) => {
                  const id = m.id ?? m.MessageID ?? m._id;
                  const from = m.from ?? m.senderEmail ?? m.email ?? 'Unknown sender';
                  const subject = m.subject ?? 'No subject';
                  const body = m.body ?? m.message ?? '';
                  const isRead = m.isRead ?? m.read ?? false;
                  const created = m.createdAt ?? m.CreatedAt ?? m.date ?? null;

                  return (
                    <div key={String(id)} className="p-6 hover:bg-navy-50">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${isRead ? 'bg-gray-100 text-gray-800' : 'bg-yellow-100 text-yellow-800'}`}>
                              {isRead ? 'Read' : 'Unread'}
                            </span>
                            <h3 className="text-navy-800 font-semibold">{subject}</h3>
                          </div>
                          <p className="text-navy-600 text-sm mt-1">From: {from}</p>
                          {created && (
                            <p className="text-navy-500 text-xs mt-1">
                              {new Date(created).toLocaleString('en-ZA')}
                            </p>
                          )}
                        </div>
                      </div>

                      {body && <p className="text-navy-700 text-sm mt-3 whitespace-pre-wrap">{body}</p>}
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-4 border-t border-navy-100 flex items-center justify-between">
                <div className="text-sm text-navy-600">Page {page} of {totalPages}</div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 border border-navy-200 rounded-lg disabled:opacity-50 hover:bg-navy-50"
                  >
                    Prev
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1 border border-navy-200 rounded-lg disabled:opacity-50 hover:bg-navy-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default AdminMessages;
