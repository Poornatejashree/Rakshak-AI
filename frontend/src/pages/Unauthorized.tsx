import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";

export const Unauthorized: React.FC = () => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] text-center px-4 select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md p-8 glass-card border border-rose-500/20 rounded-2xl shadow-xl flex flex-col items-center"
      >
        <div className="bg-rose-500/10 text-rose-500 p-4 rounded-full mb-5 border border-rose-500/20 animate-pulse">
          <ShieldAlert className="w-10 h-10" />
        </div>

        <h1 className="font-display font-bold text-2xl tracking-wide text-rose-500 mb-2">
          Security Alert: Access Denied
        </h1>

        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 font-mono leading-relaxed">
          Your credentials do not carry the cryptographic clearance level required for this intelligence vector. All access failures are registered at root.
        </p>

        <Link
          to="/"
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-slate-900 border border-slate-800 rounded-lg text-sm font-semibold text-slate-300 hover:text-white hover:border-slate-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Hub</span>
        </Link>
      </motion.div>
    </div>
  );
};
