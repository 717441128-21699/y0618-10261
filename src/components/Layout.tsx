import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import Toaster from "@/components/Toaster";

export default function Layout() {
  const [mobileNav, setMobileNav] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <aside className="hidden w-64 shrink-0 border-r border-vault-border bg-vault-surface/60 backdrop-blur-xl md:block">
        <Sidebar />
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 items-center gap-3 border-b border-vault-border bg-vault-base/70 px-4 backdrop-blur-xl md:hidden">
          <button
            onClick={() => setMobileNav(true)}
            className="btn-subtle h-8 w-8 p-0"
            aria-label="打开导航"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-sm font-semibold tracking-wide text-vault-text">
            Nebula Vault
          </span>
        </header>

        <main className="relative flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>

      <AnimatePresence>
        {mobileNav && (
          <motion.div
            className="fixed inset-0 z-50 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileNav(false)}
            />
            <motion.div
              className="absolute left-0 top-0 h-full w-72 border-r border-vault-border bg-vault-surface"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
            >
              <button
                onClick={() => setMobileNav(false)}
                className="absolute right-3 top-5 btn-subtle h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </button>
              <Sidebar onNavigate={() => setMobileNav(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Toaster />
    </div>
  );
}
