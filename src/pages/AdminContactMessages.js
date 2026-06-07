import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getContactMessages, updateContactMessage, deleteContactMessage } from "../services/api";

const fmtDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) : "";

const statusClass = (status) => {
  if (status === "resolved") return "bg-emerald-50 text-emerald-700";
  if (status === "read") return "bg-cyan-50 text-cyan-700";
  return "bg-amber-50 text-amber-700";
};

function AdminContactMessages() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [tab, setTab] = useState("new");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState({});
  const [actionMsg, setActionMsg] = useState("");

  const loadMessages = useCallback(() => {
    setLoading(true);
    setError("");
    getContactMessages()
      .then((res) => setMessages(res.data?.messages || []))
      .catch((err) => setError(err.response?.data?.message || "Unable to load contact messages."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem("user");
    if (!raw) { navigate("/login"); return; }
    try {
      const user = JSON.parse(raw);
      if (user.role !== "admin") { navigate("/login"); return; }
    } catch {
      navigate("/login");
      return;
    }
    loadMessages();
  }, [navigate, loadMessages]);

  const handleStatus = async (messageId, status) => {
    setActionMsg("");
    try {
      await updateContactMessage(messageId, {
        status,
        adminNote: notes[messageId] || undefined,
      });
      setActionMsg(status === "resolved" ? "Message marked as resolved." : "Message marked as read.");
      loadMessages();
    } catch (err) {
      setActionMsg(err.response?.data?.message || "Unable to update message.");
    }
  };

  const handleDelete = async (messageId) => {
    setActionMsg("");
    try {
      await deleteContactMessage(messageId);
      setActionMsg("Message deleted.");
      loadMessages();
    } catch (err) {
      setActionMsg(err.response?.data?.message || "Unable to delete message.");
    }
  };

  const counts = {
    new: messages.filter((m) => m.status === "new").length,
    read: messages.filter((m) => m.status === "read").length,
    resolved: messages.filter((m) => m.status === "resolved").length,
    all: messages.length,
  };

  const listed = tab === "all" ? messages : messages.filter((m) => m.status === tab);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <button
          onClick={() => navigate("/admin-panel")}
          className="mb-6 flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
        >
          &#8592; Back to Dashboard
        </button>

        <div className="mb-6 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-teal-600">Admin Inbox</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Contact Messages</h1>
          <p className="mt-2 text-sm text-slate-500">Review messages sent from the public Contact page.</p>
        </div>

        <div className="mb-6 grid gap-3 sm:grid-cols-4">
          {[
            ["new", "New"],
            ["read", "Read"],
            ["resolved", "Resolved"],
            ["all", "Total"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-2xl bg-white p-4 text-left shadow-sm ring-1 transition ${
                tab === key ? "ring-teal-400" : "ring-slate-200 hover:ring-teal-200"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{counts[key]}</p>
            </button>
          ))}
        </div>

        {actionMsg && (
          <div className="mb-5 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-800">{actionMsg}</div>
        )}
        {error && (
          <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
        )}

        <div className="space-y-4">
          {loading ? (
            [1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-white ring-1 ring-slate-100" />)
          ) : listed.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center text-sm text-slate-400 shadow-sm ring-1 ring-slate-200">
              No {tab === "all" ? "" : tab} contact messages.
            </div>
          ) : (
            listed.map((item) => (
              <div key={item._id} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-sm font-bold text-teal-700">
                      {item.name?.charAt(0).toUpperCase() || "M"}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-400">{item.email} &middot; {fmtDate(item.createdAt)}</p>
                    </div>
                  </div>
                  <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass(item.status)}`}>
                    {item.status}
                  </span>
                </div>

                <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Message</p>
                  <p className="mt-2 text-sm leading-6 text-slate-800">{item.message}</p>
                </div>

                {item.adminNote && (
                  <div className="mt-3 rounded-2xl bg-teal-50 p-4 text-sm text-teal-800">
                    <span className="font-semibold">Admin note:</span> {item.adminNote}
                  </div>
                )}

                {item.status !== "resolved" && (
                  <div className="mt-4">
                    <label className="text-sm font-medium text-slate-700">Admin note</label>
                    <textarea
                      rows={2}
                      value={notes[item._id] || item.adminNote || ""}
                      onChange={(event) => setNotes((prev) => ({ ...prev, [item._id]: event.target.value }))}
                      placeholder="Optional internal note before marking resolved..."
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                    />
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {item.status === "new" && (
                    <button
                      onClick={() => handleStatus(item._id, "read")}
                      className="rounded-2xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-cyan-700"
                    >
                      Mark Read
                    </button>
                  )}
                  {item.status !== "resolved" && (
                    <button
                      onClick={() => handleStatus(item._id, "resolved")}
                      className="rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      Mark Resolved
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item._id)}
                    className="rounded-2xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

export default AdminContactMessages;
