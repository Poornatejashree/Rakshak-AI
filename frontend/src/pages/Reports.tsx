import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  Search,
  CheckCircle2,
  FileClock,
  Lock,
  Eye,
  AlertCircle
} from "lucide-react";

interface IntelReport {
  id: string;
  title: string;
  author: string;
  status: string;
  date: string;
  classification: "Secret" | "Confidential" | "Restricted" | "Internal Only";
}

export const Reports: React.FC = () => {
  const { hasRole } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Queries reports list
  const { data: reports, isLoading } = useQuery<IntelReport[]>({
    queryKey: ["intelReports", statusFilter],
    queryFn: () => {
      const url =
        statusFilter === "all"
          ? "/analytics/reports"
          : `/analytics/reports?status=${statusFilter}`;
      return api.get(url).then((res) => res.data);
    },
  });

  // Approval Mutation
  const approveMutation = useMutation({
    mutationFn: (reportId: string) =>
      api.post(`/analytics/reports/${reportId}/approve`).then((res) => res.data),
    onSuccess: (data, reportId) => {
      setToastMessage(data.message || `Approved report ${reportId}`);
      queryClient.invalidateQueries({ queryKey: ["intelReports"] });
      setTimeout(() => setToastMessage(null), 4000);
    },
  });

  const getClassificationStyle = (cls: string) => {
    switch (cls) {
      case "Secret":
        return "bg-rose-500/10 text-rose-500 border border-rose-500/20";
      case "Confidential":
        return "bg-amber-500/10 text-amber-500 border border-amber-500/20";
      case "Restricted":
        return "bg-blue-500/10 text-blue-500 border border-blue-500/20";
      default:
        return "bg-slate-500/10 text-slate-500 border border-slate-500/20";
    }
  };

  const filteredReports = reports?.filter((report) =>
    report.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    report.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white">
          Intelligence Logs & Reports
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
          OFFICIAL CLASSIFIED COMPENDIUM
        </p>
      </div>

      {/* Confirmation Toast */}
      {toastMessage && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/35 text-emerald-500 rounded-lg flex items-center space-x-2.5 text-xs font-mono">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Filtering hud */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition duration-200"
            placeholder="Search report ID or title..."
          />
        </div>

        {/* Status Category Pills */}
        <div className="flex space-x-2 w-full md:w-auto">
          {["all", "Approved", "Pending Review", "Draft"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border capitalize transition ${
                statusFilter === status
                  ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-slate-900 dark:border-slate-100 shadow-sm"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              {status === "all" ? "All Logs" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Table Grid */}
      <div className="glass-card rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 font-mono text-xs">
            Querying index registries...
          </div>
        ) : filteredReports && filteredReports.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/50 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                  <th className="py-3 px-5">ID</th>
                  <th className="py-3 px-5">Classification</th>
                  <th className="py-3 px-5">Title</th>
                  <th className="py-3 px-5">Analyst</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5">Approval State</th>
                  <th className="py-3 px-5 text-right">Clearance Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {filteredReports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-900/10 transition">
                    <td className="py-3.5 px-5 font-mono text-slate-500 dark:text-slate-400">
                      {report.id}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold tracking-wide uppercase ${getClassificationStyle(report.classification)}`}>
                        {report.classification}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-700 dark:text-slate-200">
                      {report.title}
                    </td>
                    <td className="py-3.5 px-5 text-slate-500 dark:text-slate-400">
                      {report.author}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-slate-500 dark:text-slate-400">
                      {report.date}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className={`inline-flex items-center space-x-1.5 ${
                        report.status === "Approved" ? "text-emerald-500" : "text-amber-500"
                      }`}>
                        {report.status === "Approved" ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <FileClock className="w-3.5 h-3.5 animate-pulse" />
                        )}
                        <span className="font-medium">{report.status}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2.5">
                      {report.status === "Pending Review" && hasRole(["Supervisor", "Admin"]) ? (
                        <button
                          onClick={() => approveMutation.mutate(report.id)}
                          disabled={approveMutation.isPending}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-slate-950 font-semibold rounded text-[10px] tracking-wide uppercase transition cursor-pointer"
                        >
                          {approveMutation.isPending ? "Signing..." : "Approve"}
                        </button>
                      ) : report.status === "Pending Review" ? (
                        <span className="text-[10px] text-slate-500 font-mono inline-flex items-center space-x-1">
                          <Lock className="w-3 h-3" />
                          <span>Needs Supervisor</span>
                        </span>
                      ) : (
                        <button className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-500 font-mono text-xs flex flex-col items-center justify-center space-y-2">
            <AlertCircle className="w-6 h-6 text-slate-600" />
            <span>NO MATCHING RECORDINGS IN GRID INDEX</span>
          </div>
        )}
      </div>
    </div>
  );
};
