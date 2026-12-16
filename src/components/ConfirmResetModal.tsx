import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

interface ConfirmResetModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmResetModal: React.FC<ConfirmResetModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-md rounded-2xl border border-[#D4AF37]/60 bg-gradient-to-b from-[#161B29] to-[#0B0B0D] p-6 text-center shadow-[0_0_50px_rgba(212,175,55,0.25)]"
          >
            <div className="mx-auto mb-4 w-14 h-14 rounded-full border border-amber-400/50 bg-amber-500/10 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7 text-[#F5D76E]" />
            </div>

            <h3 className="font-cinzel font-bold text-xl text-[#F5D76E] tracking-wider mb-2">
              RESET UNDIAN?
            </h3>
            <p className="text-sm text-white/75 mb-6 leading-relaxed">
              Semua kotak hadiah akan dikembalikan menjadi <strong>Available</strong> dan status pemenang peserta akan di-reset agar dapat mengikuti undian kembali.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={onCancel}
                className="px-5 py-2.5 rounded-lg border border-white/20 text-white/80 hover:bg-white/10 text-sm font-medium transition-colors cursor-pointer"
              >
                Batal (ESC)
              </button>
              <button
                onClick={onConfirm}
                className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] font-bold text-sm tracking-wider uppercase shadow-[0_0_20px_rgba(212,175,55,0.4)] hover:brightness-110 transition-all cursor-pointer"
              >
                Ya, Reset Sekarang
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
