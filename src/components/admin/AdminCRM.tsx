import React, { useState } from 'react';
import { Users, Receipt, History, ShieldCheck, Save, Trash2, AlertCircle, Plus } from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';

export const AdminCRM: React.FC = () => {
  const {
    customers,
    paymentRecords,
    paymentVerifications,
    statusHistory,
    adminUsers,
    currentUser,
    updateCustomerNotes,
    saveAdminUser,
    deleteAdminUser,
  } = useStudio();

  const [subTab, setSubTab] = useState<'customers' | 'payments' | 'history' | 'admins'>('customers');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runAction = async (fn: () => Promise<void>) => {
    setErrorMsg(null);
    try {
      await fn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Operation failed.');
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim() || !newAdminName.trim()) {
      setErrorMsg('Admin UID, Email, and Display Name are required.');
      return;
    }
    await runAction(async () => {
      await saveAdminUser({
        id: newAdminUid.trim(),
        email: newAdminEmail.trim(),
        displayName: newAdminName.trim(),
        role: 'admin',
        active: true,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#D6B27C]" />
            <span>Customers, Payment Ledger, Audit History & Admins</span>
          </h2>
          <p className="text-xs text-[#9AA0B8] mt-1">
            Owner-isolated CRM, financial advance tracking, immutable status logs, and role-based administrator access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-white/10 bg-[#0F0F1A] text-xs font-semibold w-fit">
          <button
            type="button"
            onClick={() => setSubTab('customers')}
            className={`px-3 py-1.5 rounded-lg ${subTab === 'customers' ? 'bg-[#D6B27C] text-[#0A0B0F]' : 'text-[#9AA0B8] hover:text-white'}`}
          >
            Customers ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('payments')}
            className={`px-3 py-1.5 rounded-lg ${subTab === 'payments' ? 'bg-[#D6B27C] text-[#0A0B0F]' : 'text-[#9AA0B8] hover:text-white'}`}
          >
            Payments ({paymentRecords.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3 py-1.5 rounded-lg ${subTab === 'history' ? 'bg-[#D6B27C] text-[#0A0B0F]' : 'text-[#9AA0B8] hover:text-white'}`}
          >
            Audit ({statusHistory.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('admins')}
            className={`px-3 py-1.5 rounded-lg ${subTab === 'admins' ? 'bg-[#D6B27C] text-[#0A0B0F]' : 'text-[#9AA0B8] hover:text-white'}`}
          >
            Admins ({adminUsers.length})
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {subTab === 'customers' && (
        customers.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0F0F1A] p-10 text-center text-xs text-[#9AA0B8]">
            No customer profiles recorded yet. Profiles are created automatically when clients submit bookings.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customers.map((c) => {
              const draft = noteDrafts[c.id] ?? c.notes ?? '';
              return (
                <div key={c.id} className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-5 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-display font-bold text-white">{c.name}</h3>
                      <p className="text-[#D6B27C] font-mono">{c.email}</p>
                      <p className="text-[#9AA0B8] mt-0.5">
                        {c.phone || 'No phone'} {c.instagramHandle ? `• ${c.instagramHandle}` : ''}
                      </p>
                    </div>
                    {c.lastBookingRef && (
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[#C9CDD6]">
                        {c.lastBookingRef}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                      placeholder="Private owner notes..."
                      className="flex-1 rounded-xl border border-white/10 bg-[#07070D] px-3 py-1.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => runAction(() => updateCustomerNotes(c.id, draft))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold"
                    >
                      <Save className="w-3.5 h-3.5 text-[#D6B27C]" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {subTab === 'payments' && (
        <div className="space-y-4">
          {paymentRecords.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#0F0F1A] p-10 text-center text-xs text-[#9AA0B8]">
              No payment ledger entries yet.
            </div>
          ) : (
            <div className="space-y-3">
              {paymentRecords.map((pr) => {
                const verifications = paymentVerifications.filter((v) => v.bookingId === pr.bookingId);
                return (
                  <div key={pr.id} className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-[#D6B27C]" />
                        <span className="font-mono text-white font-semibold">{pr.bookingRef}</span>
                        <span className="px-2 py-0.5 rounded bg-white/5 text-[#C9CDD6] font-mono">
                          {pr.paymentStatus}
                        </span>
                      </div>
                      <p className="text-[#9AA0B8]">
                        Paid: INR {pr.paidAmountInr.toLocaleString('en-IN')} • Total:{' '}
                        {pr.totalAmountInr ? `INR ${pr.totalAmountInr.toLocaleString('en-IN')}` : 'Custom Quote'}
                        {pr.paymentReference ? ` • UTR: ${pr.paymentReference}` : ''}
                      </p>
                      {verifications.length > 0 && (
                        <p className="text-[11px] text-[#D6B27C] font-mono">
                          Latest UTR Proof: {verifications[0].submittedUtr} ({verifications[0].verificationStatus})
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-[#9AA0B8]">
                      {pr.verifiedAt ? `Verified ${new Date(pr.verifiedAt).toLocaleDateString()}` : 'Unverified'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'history' && (
        statusHistory.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0F0F1A] p-10 text-center text-xs text-[#9AA0B8]">
            No status transitions logged yet.
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#0F0F1A] divide-y divide-white/8 text-xs">
            {statusHistory.map((h) => (
              <div key={h.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <History className="w-4 h-4 text-[#D6B27C] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-white font-medium">
                      <span className="uppercase font-mono text-[10px] text-[#D6B27C] mr-1.5">
                        {h.entityType}
                      </span>
                      {h.entityRef || h.entityId}: {h.previousStatus ? `${h.previousStatus} -> ` : ''}
                      <strong>{h.newStatus}</strong>
                    </p>
                    <p className="text-[11px] text-[#9AA0B8]">
                      By {h.changedBy}
                      {h.note ? ` • ${h.note}` : ''}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#9AA0B8]">
                  {new Date(h.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )
      )}

      {subTab === 'admins' && (
        <div className="space-y-5">
          <form onSubmit={handleAddAdmin} className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-5 space-y-4">
            <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D6B27C]" />
              <span>Authorize Verified Google Admin (Zero-Trust Roster)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase Auth UID"
                className="rounded-xl border border-white/12 bg-[#07070D] px-3.5 py-2 text-xs font-mono text-white focus:border-[#D6B27C] focus:outline-none"
              />
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Verified Google Email"
                className="rounded-xl border border-white/12 bg-[#07070D] px-3.5 py-2 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Display Name"
                  className="flex-1 rounded-xl border border-white/12 bg-[#07070D] px-3.5 py-2 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#D6B27C] text-[#0A0B0F] text-xs font-bold hover:bg-[#E2C290]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-2.5">
            {adminUsers.map((adm) => (
              <div key={adm.id} className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-white">{adm.displayName}</strong>
                    <span className="px-2 py-0.5 rounded bg-[#D6B27C]/15 text-[#D6B27C] font-mono uppercase text-[10px]">
                      {adm.role}
                    </span>
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] ${adm.active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>
                      {adm.active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="text-[#9AA0B8] font-mono mt-0.5">
                    {adm.email} • UID: {adm.id}
                  </p>
                </div>
                {adm.id !== currentUser.id && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        runAction(() =>
                          saveAdminUser({
                            id: adm.id,
                            email: adm.email,
                            displayName: adm.displayName,
                            role: adm.role,
                            active: !adm.active,
                          })
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#07070D] text-white hover:border-[#D6B27C]"
                    >
                      {adm.active ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      aria-label="Remove admin"
                      onClick={() => runAction(() => deleteAdminUser(adm.id))}
                      className="p-1.5 rounded-lg border border-white/10 text-[#9AA0B8] hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
