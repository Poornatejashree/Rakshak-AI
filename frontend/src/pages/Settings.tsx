import React from "react";
import { useAuth } from "../context/AuthContext";
import { Database, Fingerprint, Lock, AlertCircle } from "lucide-react";

export const Settings: React.FC = () => {
  const { user } = useAuth();

  const permissionMatrix = [
    { module: "General Dashboard Stats", Admin: "Full", Supervisor: "Full", Investigator: "Full", Analyst: "Full" },
    { module: "Crime Analytics charts", Admin: "Full", Supervisor: "Full", Investigator: "Full", Analyst: "Full" },
    { module: "Crime Hotspots map", Admin: "Full", Supervisor: "Full", Investigator: "Full", Analyst: "Full" },
    { module: "Criminal Network Cytoscape", Admin: "Full", Supervisor: "Full", Investigator: "Full", Analyst: "Full" },
    { module: "ML Prediction forecasting", Admin: "Full", Supervisor: "Full", Investigator: "Deny", Analyst: "Full" },
    { module: "Supervisor Reports approval", Admin: "Full", Supervisor: "Full", Investigator: "Deny", Analyst: "Deny" },
    { module: "Platform Settings / Configs", Admin: "Full", Supervisor: "Full", Investigator: "Deny", Analyst: "Deny" },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white">
          Platform Configuration
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
          OPERATIONAL SECURITY PARAMETERS
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Account Identity & Logs */}
        <div className="lg:col-span-1 space-y-6">
          {/* Identity HUD */}
          <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <Fingerprint className="w-4 h-4 text-cyan-400" />
              <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                Cryptographic Credentials
              </h3>
            </div>

            {user && (
              <div className="space-y-3 font-mono text-xs">
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-400">
                    Operator ID
                  </span>
                  <span className="text-slate-800 dark:text-slate-200 font-bold">
                    {user.username}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-400">
                    Linked Clearance Email
                  </span>
                  <span className="text-slate-800 dark:text-slate-200">
                    {user.email}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-400">
                    Clearance Tier
                  </span>
                  <span className="inline-block mt-1 bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded text-[10px] font-bold">
                    {user.role}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Database Info */}
          <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <Database className="w-4 h-4 text-cyan-400" />
              <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
                Database Synced Engine
              </h3>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div>
                <span className="block text-[9px] uppercase tracking-wider text-slate-400">
                  SQL Provider
                </span>
                <span className="text-slate-800 dark:text-slate-200 font-bold">
                  PostgreSQL (Docker Context)
                </span>
              </div>
              <div>
                <span className="block text-[9px] uppercase tracking-wider text-slate-400">
                  Active Connection Max Pool
                </span>
                <span className="text-slate-800 dark:text-slate-200">
                  20 Slots
                </span>
              </div>
              <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg flex items-start space-x-2 text-[10px] text-cyan-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-cyan-500 mt-0.5" />
                <span>
                  Tables verified: User tables, Activity log tables, and Crime Analytics datasets indices synced.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Permission Matrix */}
        <div className="lg:col-span-2 glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center space-x-2 mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
            <Lock className="w-4.5 h-4.5 text-cyan-400" />
            <h3 className="font-display font-semibold text-sm text-slate-800 dark:text-white uppercase tracking-wider">
              Role-Based Access Clearance Matrix
            </h3>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="bg-slate-100/50 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="py-2.5 px-4">Module Vector</th>
                  <th className="py-2.5 px-4 text-center">Admin</th>
                  <th className="py-2.5 px-4 text-center">Supervisor</th>
                  <th className="py-2.5 px-4 text-center">Investigator</th>
                  <th className="py-2.5 px-4 text-center">Analyst</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {permissionMatrix.map((row) => (
                  <tr key={row.module} className="hover:bg-slate-100/20 dark:hover:bg-slate-900/5 transition">
                    <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                      {row.module}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-emerald-500 font-bold">{row.Admin}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-emerald-500 font-bold">{row.Supervisor}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {row.Investigator === "Full" ? (
                        <span className="text-emerald-500 font-bold">Full</span>
                      ) : (
                        <span className="text-rose-500 font-bold">Deny</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {row.Analyst === "Full" ? (
                        <span className="text-emerald-500 font-bold">Full</span>
                      ) : (
                        <span className="text-rose-500 font-bold">Deny</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
