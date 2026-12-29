import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title = 'Are you sure?',
  description = '',
  badge = '',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  loading = false,
  onConfirm,
  onCancel
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !loading && onCancel?.()}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.92, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 14 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm p-6 bg-white border-[4px] border-black rounded-3xl shadow-[10px_10px_0_0_#000]"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="w-12 h-12 flex-shrink-0 bg-red-200 border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-900" strokeWidth={2.5} />
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="p-1.5 border-2 border-black rounded-xl hover:bg-gray-100 disabled:opacity-40"
              >
                <X className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>

            <h2 className="text-xl font-bold tracking-tight mb-1.5">{title}</h2>

            {description && (
              <p className="text-sm font-medium text-gray-600 leading-relaxed mb-4">
                {description}
              </p>
            )}

            {badge && (
              <div className="inline-block px-3 py-1 mb-5 font-mono text-xs font-extrabold uppercase bg-[#FFE600] border-2 border-black rounded-full">
                {badge}
              </div>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="flex-1 py-3 text-xs font-bold uppercase text-black bg-[#F4F4F0] rounded-2xl nb-btn disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className="flex-1 py-3 text-xs font-bold uppercase text-white bg-red-600 rounded-2xl nb-btn disabled:opacity-60"
              >
                {loading ? 'Deleting...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
