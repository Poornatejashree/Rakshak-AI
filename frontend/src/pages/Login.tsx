import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Shield, Lock, User, AlertTriangle, Eye, EyeOff } from "lucide-react";
import { motion } from "framer-motion";

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Please input all authentication credentials.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await login(username, password);
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Invalid credentials. Terminal access denied.");
    } finally {
      setLoading(false);
    }
  };

  // Helper function to inject mock users for review/testing
  const handleQuickInject = (role: string) => {
    switch (role) {
      case "Admin":
        setUsername("admin@rakshak.gov");
        setPassword("admin123");
        break;
      case "Investigator":
        setUsername("investigator@rakshak.gov");
        setPassword("investigator123");
        break;
      case "Analyst":
        setUsername("analyst@rakshak.gov");
        setPassword("analyst123");
        break;
      case "Supervisor":
        setUsername("supervisor@rakshak.gov");
        setPassword("supervisor123");
        break;
    }
    setError(null);
  };


  return (
    <div className="min-h-screen relative flex items-center justify-center bg-[#030712] overflow-hidden px-4 select-none">
      {/* Tactical cyber grid background animation */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35"></div>

      {/* Police siren top glow effect */}
      <div className="absolute top-0 left-1/4 w-[35rem] h-[15rem] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute top-0 right-1/4 w-[35rem] h-[15rem] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none"></div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative z-10"
      >
        {/* Terminal Header */}
        <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Shield className="w-5 h-5 text-cyan-400" />
            <span className="font-display font-bold tracking-widest text-slate-200 text-sm">
              RAKSHAK AI COMMAND
            </span>
          </div>
          <span className="text-[10px] text-cyan-400 font-mono tracking-wider animate-pulse">
            SECURE PORTAL v1.0.0
          </span>
        </div>

        <div className="p-8">
          {/* Government Warning Banner */}
          <div className="mb-6 p-3 bg-red-950/20 border border-red-900/30 rounded-lg flex items-start space-x-3 text-red-400/90 text-xs">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-red-500" />
            <div>
              <span className="font-bold uppercase tracking-wider block mb-0.5">
                Restricted Terminal Access
              </span>
              This system is restricted to authorized intelligence personnel only. All interactions are audited and logged under federal compliance.
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username/Email */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Operator Username / Email
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-sm focus:outline-none focus:border-cyan-500/60 transition duration-200"
                  placeholder="Enter credential ID..."
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Security Passphrase
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-sm focus:outline-none focus:border-cyan-500/60 transition duration-200"
                  placeholder="Enter cryptographic key..."
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-xs text-red-400 font-mono text-center bg-red-950/10 py-2 border border-red-900/20 rounded"
              >
                {error}
              </motion.div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800 text-slate-950 text-sm font-semibold tracking-wider uppercase py-3 rounded-lg shadow-lg shadow-cyan-600/10 hover:shadow-cyan-500/20 active:scale-[0.99] transition duration-200 cursor-pointer"
            >
              {loading ? "Establishing Secure Link..." : "Authenticate Access"}
            </button>
          </form>

          {/* Quick Login Helper Panel */}
          <div className="mt-8 pt-6 border-t border-slate-800/80">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3.5 text-center">
              Simulation Credential Injector
            </h4>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {["Admin", "Supervisor", "Investigator", "Analyst"].map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleQuickInject(role)}
                  className="px-2 py-2 rounded bg-slate-950 border border-slate-800/80 text-[10px] font-semibold text-slate-300 hover:bg-slate-800/50 hover:border-cyan-500/30 hover:text-cyan-400 transition text-center cursor-pointer capitalize"
                >
                  {role}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
