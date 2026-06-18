import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useToastStore } from "@/store/toastStore";

export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className="pointer-events-none fixed top-5 right-5 z-[80] flex w-[340px] max-w-[calc(100vw-2.5rem)] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.type === "success" ? CheckCircle2 : t.type === "error" ? AlertCircle : Info;
          const accent =
            t.type === "success" ? "text-jade" : t.type === "error" ? "text-coral" : "text-azure";
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="vault-raised pointer-events-auto flex items-start gap-2.5 rounded-xl p-3 shadow-panel"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${accent}`} />
              <div className="min-w-0 flex-1 text-sm text-vault-text">{t.message}</div>
              <button
                onClick={() => dismiss(t.id)}
                className="text-vault-faint transition hover:text-vault-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
