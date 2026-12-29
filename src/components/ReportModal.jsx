import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flag, X } from 'lucide-react';
import { apiFetch } from '../utils/auth';
import { useToast } from '../context/ToastContext';

const REASONS = [
  'Fake / Misleading',
  'Spam / Scam',
  'Broken / Unsafe Link',
  'Abusive / Inappropriate'
];

export default function ReportModal({ target, onClose, onReported }) {
  const { showToast } = useToast();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!target || submitting) return;
    setSubmitting(true);

    try {
      const res = await apiFetch('/api/admin/report', {
        method: 'POST',
        body: JSON.stringify({
          targetType: target.targetType,
          targetId: target.targetId,
          reason,
          details
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message || 'Report submitted.', 'success', 4500);
        onReported?.(data);
        setDetails('');
        onClose();
      } else {
        showToast(data.message || 'Could not submit report.', 'error');
      }
    } catch {
      showToast('Network error submitting report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.94, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 14 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 bg-white border-4 border-black rounded-3xl shadow-[10px_10px_0_0_#000]"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex items-center gap-2">
                <Flag className="w-5 h-5" strokeWidth={2.5} />
                <h2 className="text-xl font-bold">Report Public Content</h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 border-2 border-black rounded-xl hover:bg-gray-100"
              >
                <X className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>

            {target.preview && (
              <div className="p-3 mb-4 text-xs font-medium bg-[#F4F4F0] border-2 border-black rounded-xl truncate">
                {target.preview}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              <div>
                <label className="block mb-2 text-xs font-bold uppercase tracking-wider">Reason</label>
                <div className="flex flex-col gap-2">
                  {REASONS.map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setReason(item)}
                      className={`px-3.5 py-2.5 text-left text-xs font-bold border-2 border-black rounded-xl transition-all ${
                        reason === item
                          ? 'bg-[#FFE600] shadow-none translate-y-[1px]'
                          : 'bg-white hover:bg-gray-50 shadow-[2px_2px_0_0_#000]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block mb-1 text-xs font-bold uppercase tracking-wider">
                  Extra Note (Optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Briefly explain what is fake, broken, or abusive..."
                  className="w-full px-3.5 py-2 text-xs font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                />
              </div>

              <p className="text-[11px] font-medium text-gray-500">
                Items reported by 3 different users are auto-hidden until an admin reviews them.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 text-sm font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
