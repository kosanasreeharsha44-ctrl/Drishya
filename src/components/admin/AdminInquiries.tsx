import React, { useState } from 'react';
import { Inbox, Trash2, ExternalLink, Lightbulb, Star, CheckCircle2, AlertCircle } from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';
import type { IdeaSubmission, Inquiry } from '../../types/index.ts';

const INQUIRY_STATUSES: Inquiry['status'][] = ['New', 'Contacted', 'Converted', 'Closed'];
const CONCEPT_STATUSES: IdeaSubmission['status'][] = ['New', 'Reviewing', 'Accepted', 'Earning', 'Paid', 'Rejected'];

export const AdminInquiries: React.FC = () => {
  const {
    inquiries,
    updateInquiryStatus,
    convertInquiryToProject,
    deleteInquiry,
    ideas,
    updateIdeaStatus,
    deleteIdea,
    reviews,
    approveReview,
    deleteReview,
  } = useStudio();

  const [section, setSection] = useState<'inquiries' | 'concepts' | 'reviews'>('inquiries');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runAction = async (fn: () => Promise<void>) => {
    setErrorMsg(null);
    try {
      await fn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Database action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            <Inbox className="w-5 h-5 text-[#D6B27C]" />
            <span>Client Enquiries, Creative Concepts & Reviews</span>
          </h2>
          <p className="text-xs text-[#9AA0B8] mt-1">
            Review incoming contact queries, submitted concepts, and client testimonials stored in Firestore.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-[#0F0F1A] text-xs font-semibold w-fit">
          <button
            type="button"
            onClick={() => setSection('inquiries')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              section === 'inquiries' ? 'bg-[#D6B27C] text-[#0A0B0F]' : 'text-[#9AA0B8] hover:text-white'
            }`}
          >
            Enquiries ({inquiries.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('concepts')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              section === 'concepts' ? 'bg-[#D6B27C] text-[#0A0B0F]' : 'text-[#9AA0B8] hover:text-white'
            }`}
          >
            Concepts ({ideas.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('reviews')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              section === 'reviews' ? 'bg-[#D6B27C] text-[#0A0B0F]' : 'text-[#9AA0B8] hover:text-white'
            }`}
          >
            Reviews ({reviews.length})
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {section === 'inquiries' && (
        inquiries.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0F0F1A] p-10 text-center space-y-2">
            <Inbox className="w-8 h-8 text-[#D6B27C] mx-auto opacity-75" />
            <p className="text-sm font-display font-bold text-white">No enquiries yet</p>
            <p className="text-xs text-[#9AA0B8]">
              Messages submitted from the Contact & Queries form appear here in real time.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {inquiries.map((inq) => (
              <div key={inq.id} className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-5 space-y-3 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[#D6B27C]">{inq.id}</span>
                      <span className="text-[#9AA0B8]">{new Date(inq.createdAt).toLocaleString()}</span>
                    </div>
                    <h3 className="text-sm font-display font-bold text-white mt-1">
                      {inq.name} • <span className="text-[#D6B27C] font-normal">{inq.email}</span>
                      {inq.phone ? ` • ${inq.phone}` : ''}
                    </h3>
                    <p className="text-[#9AA0B8]">
                      Topic: {inq.service.replace(/_/g, ' ').toUpperCase()}
                      {inq.deadline ? ` • Target Date: ${inq.deadline}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={inq.status}
                      onChange={(e) =>
                        runAction(() => updateInquiryStatus(inq.id, e.target.value as Inquiry['status']))
                      }
                      className="rounded-lg border border-white/15 bg-[#07070D] px-2.5 py-1.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
                    >
                      {INQUIRY_STATUSES.map((st) => (
                        <option key={st} value={st} className="bg-[#07070D]">
                          {st}
                        </option>
                      ))}
                    </select>
                    {inq.status !== 'Converted' && (
                      <button
                        type="button"
                        onClick={() => runAction(async () => { await convertInquiryToProject(inq.id); })}
                        className="px-3 py-1.5 rounded-lg bg-[#D6B27C]/15 border border-[#D6B27C]/35 text-[#D6B27C] hover:bg-[#D6B27C]/25 font-semibold"
                      >
                        Convert to Project
                      </button>
                    )}
                    {confirmDeleteId === inq.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await runAction(() => deleteInquiry(inq.id));
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label="Delete inquiry"
                        onClick={() => setConfirmDeleteId(inq.id)}
                        className="p-1.5 rounded-lg border border-white/10 text-[#9AA0B8] hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-white/8 bg-[#07070D] p-3 text-[#C9CDD6] space-y-1.5">
                  <p>{inq.details}</p>
                  {inq.referenceLink && (
                    <a
                      href={inq.referenceLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#D6B27C] hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open Reference Link</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {section === 'concepts' && (
        ideas.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0F0F1A] p-10 text-center space-y-2">
            <Lightbulb className="w-8 h-8 text-[#D6B27C] mx-auto opacity-75" />
            <p className="text-sm font-display font-bold text-white">No creative concepts submitted</p>
          </div>
        ) : (
          <div className="space-y-4">
            {ideas.map((idea) => (
              <div key={idea.id} className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white">{idea.title}</h3>
                    <p className="text-[#9AA0B8]">
                      {idea.name} ({idea.contact}) • {new Date(idea.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={idea.status}
                      onChange={(e) =>
                        runAction(() => updateIdeaStatus(idea.id, e.target.value as IdeaSubmission['status']))
                      }
                      className="rounded-lg border border-white/15 bg-[#07070D] px-2.5 py-1.5 text-xs text-white"
                    >
                      {CONCEPT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label="Delete concept"
                      onClick={() => runAction(() => deleteIdea(idea.id))}
                      className="p-1.5 rounded-lg border border-white/10 text-[#9AA0B8] hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="rounded-xl border border-white/8 bg-[#07070D] p-3 text-[#C9CDD6]">
                  {idea.description}
                </p>
              </div>
            ))}
          </div>
        )
      )}

      {section === 'reviews' && (
        reviews.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0F0F1A] p-10 text-center space-y-2">
            <Star className="w-8 h-8 text-[#D6B27C] mx-auto opacity-75" />
            <p className="text-sm font-display font-bold text-white">No customer reviews submitted</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-white/10 bg-[#0F0F1A] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-white text-sm">{rev.clientName}</strong>
                    <span className="text-[#D6B27C] font-mono">{rev.rating}/5</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                        rev.isApproved
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {rev.isApproved ? 'Published' : 'Pending Approval'}
                    </span>
                  </div>
                  <p className="text-[#C9CDD6]">{rev.comment}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => runAction(() => approveReview(rev.id))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 bg-[#07070D] text-white hover:border-[#D6B27C]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#D6B27C]" />
                    <span>{rev.isApproved ? 'Hide' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Delete review"
                    onClick={() => runAction(() => deleteReview(rev.id))}
                    className="p-1.5 rounded-lg border border-white/10 text-[#9AA0B8] hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
};
