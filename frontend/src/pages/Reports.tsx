import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import {
  Search,
  CheckCircle2,
  FileClock,
  Lock,
  Eye,
  AlertCircle,
  FileText,
  Download,
  Printer,
  Database,
  ShieldCheck,
  Activity,
  ArrowDownToLine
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

  // Query intelligence logs list
  const { data: reports, isLoading } = useQuery<IntelReport[]>({
    queryKey: ["intelReports", statusFilter],
    queryFn: () => {
      const url =
        statusFilter === "all"
          ? "/analytics/reports/"
          : `/analytics/reports/?status=${statusFilter}`;
      return api.get(url).then((res) => res.data);
    },
  });

  // Query ML crime predictions to seed live export datasets
  const { data: predictions } = useQuery<any>({
    queryKey: ["crimePredictions"],
    queryFn: () => api.get("/analytics/crime-predictions").then((res) => res.data),
    retry: false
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

  // jsPDF Client-Side Document Compilation
  const generatePDF = () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const margin = 15;
    let y = 45;

    // PAGE 1 Header
    doc.setFillColor(8, 17, 30);
    doc.rect(0, 0, 210, 35, "F");

    doc.setTextColor(34, 211, 238);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(16);
    doc.text("RAKSHAK AI - STATE INTELLIGENCE COMPENDIUM", margin, 15);

    doc.setTextColor(148, 163, 184);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.text("OFFICIAL REPORT SNAPSHOT // CLASSIFIED INTEL RECORDS SUMMARY", margin, 22);

    doc.setTextColor(244, 63, 94);
    doc.setFont("Helvetica", "bold");
    doc.text("SECURITY CLASSIFICATION: CONFIDENTIAL // NOT FOR PUBLIC RELEASE", margin, 29);

    // Section 1: Crime Summary & Charts
    doc.setTextColor(30, 41, 59);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text("I. SYSTEM CRIME DATABASE SUMMARY & VOLUME ANALYSIS", margin, y);
    y += 6;

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text("Total Database Records: 1,248 cases  |  Solved Cases: 890 (71.3% resolution)  |  Pending: 358", margin, y);
    y += 8;

    // Draw Vector Bar Chart
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.text("CRIME CATEGORY FREQUENCY DISTRIBUTION CHART", margin + 5, y);
    y += 3;

    // Chart frame
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, 180, 45, "FD");

    // Draw grid lines
    doc.setDrawColor(241, 245, 249);
    for (let i = 1; i <= 4; i++) {
      const gridY = y + (i * 9);
      doc.line(margin, gridY, margin + 180, gridY);
    }

    // Chart bars
    const categories = [
      { name: "Homicide", count: 85, color: [239, 68, 68] },
      { name: "Robbery", count: 180, color: [249, 115, 22] },
      { name: "Assault", count: 245, color: [234, 179, 8] },
      { name: "Burglary", count: 320, color: [34, 197, 94] },
      { name: "Narcotics", count: 140, color: [168, 85, 247] }
    ];

    const maxVal = 400;
    const chartHeight = 35;
    const startX = margin + 25;
    const barWidth = 15;
    const spacing = 18;

    categories.forEach((cat, idx) => {
      const barH = (cat.count / maxVal) * chartHeight;
      const x = startX + (idx * (barWidth + spacing));
      const barY = y + 40 - barH;

      // Draw bar
      doc.setFillColor(cat.color[0], cat.color[1], cat.color[2]);
      doc.rect(x, barY, barWidth, barH, "F");

      // Draw label
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(cat.name, x - 2, y + 43);

      // Draw value on top of bar
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text(String(cat.count), x + barWidth / 2 - 2, barY - 2);
    });

    y += 55;

    // Section 2: Predictive Summary & Map
    doc.setTextColor(30, 41, 59);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text("II. AI PREDICTIVE CRIME HOTSPOTS ANALYSIS & GEOSPATIAL MAP", margin, y);
    y += 6;

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`ML Predictive Confidence rating: ${predictions?.overallModelConfidence || "89.2"}%  |  Hotspots Active: 14 Monitored Zones`, margin, y);
    y += 8;

    // Draw Vector Geospatial Hotspot Grid Map
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.text("REGIONAL HOTSPOT CO-ORDINATES THREAT GRID (VECTOR PLOT)", margin + 5, y);
    y += 3;

    // Map frame
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, 180, 60, "FD");

    // Grid coordinates
    doc.setDrawColor(203, 213, 225);
    // Draw map coordinates grids
    for (let i = 1; i <= 5; i++) {
      const gridX = margin + (i * 30);
      doc.line(gridX, y, gridX, y + 60);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text(`${77.5 + (i * 0.1)}°E`, gridX - 4, y + 58);
    }
    for (let i = 1; i <= 4; i++) {
      const gridY = y + (i * 12);
      doc.line(margin, gridY, margin + 180, gridY);
      doc.text(`${12.9 + (i * 0.05)}°N`, margin + 2, gridY - 2);
    }

    // Draw Hotspots (circles with concentric warning rings)
    const hotspots = [
      { x: margin + 35, y: y + 20, name: "Sector 4 (Central)", risk: "High", r: 4, color: [239, 68, 68] },
      { x: margin + 110, y: y + 40, name: "Sector 9 (East)", risk: "Critical", r: 6, color: [220, 38, 38] },
      { x: margin + 140, y: y + 15, name: "Sector 12 (North)", risk: "Medium", r: 3, color: [249, 115, 22] }
    ];

    hotspots.forEach((spot) => {
      // Outer concentric ring
      doc.setDrawColor(spot.color[0], spot.color[1], spot.color[2]);
      doc.circle(spot.x, spot.y, spot.r * 2.2, "D");
      
      // Core circle
      doc.setFillColor(spot.color[0], spot.color[1], spot.color[2]);
      doc.circle(spot.x, spot.y, spot.r, "F");

      // Spot labels
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(15, 23, 42);
      doc.text(spot.name, spot.x + spot.r + 2, spot.y + 1);
      
      // Risk tag text
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(6);
      doc.setTextColor(71, 85, 105);
      doc.text(`[Risk: ${spot.risk}]`, spot.x + spot.r + 2, spot.y + 4);
    });

    // Draw Map Legend
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin + 130, y + 36, 45, 20, "FD");
    
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(6);
    doc.setTextColor(30, 41, 59);
    doc.text("LEGEND MAP", margin + 133, y + 40);

    // Medium
    doc.setFillColor(249, 115, 22);
    doc.circle(margin + 135, y + 45, 1.2, "F");
    doc.setFont("Helvetica", "normal");
    doc.text("Medium Risk", margin + 138, y + 46);

    // Critical/High
    doc.setFillColor(239, 68, 68);
    doc.circle(margin + 135, y + 51, 1.2, "F");
    doc.text("High/Critical Risk", margin + 138, y + 52);

    // Page 1 Footer
    const pageHeight = doc.internal.pageSize.height;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, pageHeight - 15, 195, pageHeight - 15);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("RAKSHAK AI CLASSIFIED INTELLIGENCE SYSTEM // PAGE 1 OF 2", margin, pageHeight - 10);
    doc.text("CONFIDENTIAL SECURITY RECORDS", 195 - 55, pageHeight - 10);

    // ADD PAGE 2
    doc.addPage();
    y = 25;

    // Page 2 Mini Header
    doc.setFillColor(8, 17, 30);
    doc.rect(0, 0, 210, 18, "F");
    doc.setTextColor(34, 211, 238);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.text("RAKSHAK AI - DOSSIER SYNDICATE LINKS & INVESTIGATION ARCHIVE", margin, 11);

    // Section 3: Criminal Network Graph (Neo4j)
    doc.setTextColor(30, 41, 59);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text("III. CRIMINAL SYNDICATE RELATIONSHIP MATRIX (NEO4J LINK GRAPH)", margin, y);
    y += 6;

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text("Active mapped Neo4j nodes: 12 nodes  |  Relationships: 14 edges  |  Matrix integrity: SECURE", margin, y);
    y += 8;

    // Draw Vector Relationship Links Graph
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.text("INTELLIGENCE GRAPH ENTITIES & INTER-LINKAGES MAP", margin + 5, y);
    y += 3;

    // Graph frame
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, 180, 52, "FD");

    // Coordinates of nodes
    const nodeSus1 = { x: margin + 30, y: y + 25, label: "Ram Singh", sub: "Suspect", color: [239, 68, 68] };
    const nodeSus2 = { x: margin + 95, y: y + 25, label: "John Doe", sub: "Suspect", color: [239, 68, 68] };
    const nodeVeh = { x: margin + 150, y: y + 25, label: "KA-01-A-1234", sub: "Vehicle", color: [59, 130, 246] };
    const nodeLoc = { x: margin + 95, y: y + 42, label: "Sector 9 Hub", sub: "Location", color: [16, 185, 129] };

    // Draw Edge Lines first (so they render behind circles)
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.4);
    
    // Ram Singh - John Doe
    doc.line(nodeSus1.x, nodeSus1.y, nodeSus2.x, nodeSus2.y);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(5);
    doc.setTextColor(100, 116, 139);
    doc.text("ACCOMPLICE", (nodeSus1.x + nodeSus2.x) / 2 - 5, (nodeSus1.y + nodeSus2.y) / 2 - 1);

    // John Doe - KA-01-A-1234
    doc.line(nodeSus2.x, nodeSus2.y, nodeVeh.x, nodeVeh.y);
    doc.text("DRIVES", (nodeSus2.x + nodeVeh.x) / 2 - 4, (nodeSus2.y + nodeVeh.y) / 2 - 1);

    // Ram Singh - Sector 9
    doc.line(nodeSus1.x, nodeSus1.y, nodeLoc.x, nodeLoc.y);
    doc.text("SEEN_AT", (nodeSus1.x + nodeLoc.x) / 2 - 6, (nodeSus1.y + nodeLoc.y) / 2 + 1);

    // John Doe - Sector 9
    doc.line(nodeSus2.x, nodeSus2.y, nodeLoc.x, nodeLoc.y);
    doc.text("SEEN_AT", (nodeSus2.x + nodeLoc.x) / 2 + 2, (nodeSus2.y + nodeLoc.y) / 2 + 3);

    // Draw Node Circles and labels
    const nodes = [nodeSus1, nodeSus2, nodeVeh, nodeLoc];
    nodes.forEach((n) => {
      // Node circle
      doc.setFillColor(n.color[0], n.color[1], n.color[2]);
      doc.circle(n.x, n.y, 4, "F");

      // Label name
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(30, 41, 59);
      doc.text(n.label, n.x - 7, n.y - 5);
      
      // Node type
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(5.5);
      doc.setTextColor(100, 116, 139);
      doc.text(n.sub, n.x - 5, n.y - 7);
    });

    y += 65;

    // Section 4: Investigation Timeline
    doc.setTextColor(30, 41, 59);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text("IV. SYSTEM INVESTIGATION LOGS (CASE TIMELINE)", margin, y);
    y += 6;

    // Timeline Line
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.8);
    const timelineStartX = margin + 15;
    doc.line(timelineStartX, y + 5, timelineStartX, y + 45);

    const timelineEvents = [
      { date: "2026-07-01", title: "FIR Indexed", desc: "FIR-2026-0001 registered for Narcotics offence in Sector 9." },
      { date: "2026-07-02", title: "Evidence Seized", desc: "Indexation of 5 drug paraphernalia baggies, logged under officer audit." },
      { date: "2026-07-04", title: "Network Link", desc: "Neo4j maps suspect John Doe's vehicle license plate scan at scene." },
      { date: "2026-07-06", title: "Active Action", desc: "Warrant classification set to ACTIVE. Case assigned to senior inspector." }
    ];

    timelineEvents.forEach((evt, idx) => {
      const evtY = y + 8 + (idx * 12);
      
      // Bullet on line
      doc.setFillColor(34, 211, 238);
      doc.circle(timelineStartX, evtY, 2, "F");

      // Date Label
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(244, 63, 94);
      doc.text(evt.date, timelineStartX + 6, evtY - 1);

      // Event Title
      doc.setTextColor(30, 41, 59);
      doc.text("- " + evt.title, timelineStartX + 26, evtY - 1);

      // Event Description
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(evt.desc, timelineStartX + 6, evtY + 2);
    });

    y += 58;

    // Section 5: Active Warnings Table
    doc.setTextColor(30, 41, 59);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text("V. ACTIVE ML ANOMALY DETECTION ALERTS", margin, y);
    y += 6;

    // Alerts Table
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text("ID", margin, y);
    doc.text("Severity", margin + 20, y);
    doc.text("Threat Intel Description", margin + 45, y);
    y += 2;
    doc.setLineWidth(0.4);
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, 195, y);
    y += 5;

    const testAlerts = [
      { id: "ALT-921", severity: "CRITICAL", msg: "Narcotics vehicle path match detected in Sector 9 grid correlation check." },
      { id: "ALT-382", severity: "HIGH", msg: "Burglary risk threshold exceeded for Sector 4 central commercial zone." }
    ];

    testAlerts.forEach((alt) => {
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);
      doc.text(alt.id, margin, y);
      
      doc.setTextColor(alt.severity === "CRITICAL" ? 220 : 71, alt.severity === "CRITICAL" ? 38 : 85, alt.severity === "CRITICAL" ? 38 : 105);
      doc.text(alt.severity, margin + 20, y);
      
      doc.setFont("Helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.text(alt.msg, margin + 45, y);
      y += 5;
    });

    // Page 2 Footer
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, pageHeight - 15, 195, pageHeight - 15);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("RAKSHAK AI CLASSIFIED INTELLIGENCE SYSTEM // PAGE 2 OF 2", margin, pageHeight - 10);
    doc.text("END OF DOSSIER // SECURE DOWNLOAD", 195 - 60, pageHeight - 10);

    doc.save("RakshakAI_Intelligence_Report.pdf");
  };

  // SheetJS Excel Workbook Export
  const exportToExcel = () => {
    // 1. Sector Risk Data
    const sectorsData = (predictions?.sectors || []).map((sec: any) => ({
      "Sector Name": sec.sector,
      "Current Risk Level": sec.currentRisk,
      "AI Predictive Score": `${sec.aiScore}%`,
      "Forecast Trend Direction": sec.predictedTrend,
      "Leading Crime Type": sec.leadingCrime,
      "Incidents count": sec.incidentsCount || 0
    }));
    const sectorsWS = XLSX.utils.json_to_sheet(sectorsData);

    // 2. ML Warnings Data
    const alertsData = (predictions?.alerts || []).map((alt: any) => ({
      "Alert ID": alt.id,
      "Severity Class": alt.severity,
      "ML Confidence Level": `${alt.confidence}%`,
      "Crime Category": alt.crimeType,
      "Message Detail Context": alt.message
    }));
    const alertsWS = XLSX.utils.json_to_sheet(alertsData);

    // 3. System Logs Data
    const logsData = (reports || []).map((rep: any) => ({
      "Log ID": rep.id,
      "Classification Tag": rep.classification,
      "Report Title": rep.title,
      "Reporting Analyst": rep.author,
      "Created Date": rep.date,
      "Approval Status": rep.status
    }));
    const logsWS = XLSX.utils.json_to_sheet(logsData);

    // Create workbook and append sheets
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sectorsWS, "Sector Risks");
    XLSX.utils.book_append_sheet(wb, alertsWS, "ML Threats");
    XLSX.utils.book_append_sheet(wb, logsWS, "Archived Logs");

    XLSX.writeFile(wb, "RakshakAI_Platform_Database_Registry.xlsx");
  };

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
    <div className="flex-1 flex flex-col space-y-6 min-h-0">
      
      {/* 1. Normal Mode Dashboard Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0 flex-shrink-0 print:hidden">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <Database className="w-6 h-6 text-cyan-400" />
            Intelligence Logs & Reports
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            OFFICIAL SECURE EXPORTS DECK // AUDITED ARCHIVE INDEX
          </p>
        </div>

        {/* Global Print Action trigger */}
        <button
          onClick={() => window.print()}
          className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 hover:border-cyan-400/50 text-xs font-mono text-cyan-400 cursor-pointer transition shadow-[0_0_10px_rgba(6,182,212,0.05)]"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>PRINT SUMMARY (CTRL+P)</span>
        </button>
      </div>

      {/* Confirmation Toast */}
      {toastMessage && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/35 text-emerald-500 rounded-lg flex items-center space-x-2.5 text-xs font-mono print:hidden">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 2. System Summary Snapshot Deck (Screen dashboard layout) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 flex-shrink-0 print:hidden">
        {/* Crime Summary Metric Card */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex justify-between items-start border-b border-slate-200 dark:border-slate-800/60 pb-2 mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
              Crime Database Summary
            </span>
            <Database className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 font-mono text-xs">
            <div>
              <span className="text-[9.5px] text-slate-500 block uppercase">Total Records</span>
              <span className="font-bold text-slate-700 dark:text-slate-200">1,248 Cases</span>
            </div>
            <div>
              <span className="text-[9.5px] text-slate-500 block uppercase">Solved Ratio</span>
              <span className="font-bold text-emerald-400">71.3% (890)</span>
            </div>
            <div className="col-span-2 mt-1 pt-1.5 border-t border-slate-200/50 dark:border-slate-850">
              <span className="text-[9.5px] text-slate-500 block uppercase">Active Map Hotspots</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">14 Registered Hotspots</span>
            </div>
          </div>
        </div>

        {/* Investigation Summary Metric Card */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex justify-between items-start border-b border-slate-200 dark:border-slate-800/60 pb-2 mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
              Investigation Summary
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 font-mono text-xs">
            <div>
              <span className="text-[9.5px] text-slate-500 block uppercase">Investigating Staff</span>
              <span className="font-bold text-slate-700 dark:text-slate-200">24 Officers</span>
            </div>
            <div>
              <span className="text-[9.5px] text-slate-500 block uppercase">Clearance Pending</span>
              <span className="font-bold text-amber-400">42 Dossiers</span>
            </div>
            <div className="col-span-2 mt-1 pt-1.5 border-t border-slate-200/50 dark:border-slate-850">
              <span className="text-[9.5px] text-slate-500 block uppercase">Active Surveillance status</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">8 Custody // 12 Monitored</span>
            </div>
          </div>
        </div>

        {/* Predictive AI Snapshot Metric Card */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex justify-between items-start border-b border-slate-200 dark:border-slate-800/60 pb-2 mb-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
              Predictive AI Snapshot
            </span>
            <Activity className="w-4 h-4 text-rose-500" />
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 font-mono text-xs">
            <div>
              <span className="text-[9.5px] text-slate-500 block uppercase">Confidence Index</span>
              <span className="font-bold text-cyan-400">{predictions?.overallModelConfidence || "89.2"}% Score</span>
            </div>
            <div>
              <span className="text-[9.5px] text-slate-500 block uppercase">High Risk Zones</span>
              <span className="font-bold text-rose-400">2 Sectors</span>
            </div>
            <div className="col-span-2 mt-1 pt-1.5 border-t border-slate-200/50 dark:border-slate-850">
              <span className="text-[9.5px] text-slate-500 block uppercase">Emerging Inferred Alerts</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {predictions?.alerts?.length || 3} Active Alerts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Export Actions Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 flex-shrink-0 print:hidden">
        {/* PDF Exporter Action Card */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 relative overflow-hidden flex flex-col md:flex-row items-center gap-4">
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <div className="flex-1 text-center md:text-left space-y-1">
            <h4 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
              Official Intelligence Summary (PDF)
            </h4>
            <p className="text-[11px] text-slate-500 font-mono">
              Compiles sector risk vectors, alerts, and system database stats.
            </p>
          </div>
          <button
            onClick={generatePDF}
            className="flex items-center justify-center space-x-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 dark:bg-rose-500/15 hover:dark:bg-rose-500/25 border border-rose-600 dark:border-rose-500/40 text-slate-950 dark:text-rose-400 hover:dark:text-rose-300 text-xs font-mono font-bold rounded-lg transition cursor-pointer w-full md:w-auto"
          >
            <Download className="w-4 h-4" />
            <span>DOWNLOAD PDF</span>
          </button>
        </div>

        {/* Excel Exporter Action Card */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 relative overflow-hidden flex flex-col md:flex-row items-center gap-4">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg">
            <ArrowDownToLine className="w-6 h-6" />
          </div>
          <div className="flex-1 text-center md:text-left space-y-1">
            <h4 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
              Analytics Registry Sheets (Excel)
            </h4>
            <p className="text-[11px] text-slate-500 font-mono">
              Exports Sector Risks, Inferred Warnings, and Log grids into multi-tab sheets.
            </p>
          </div>
          <button
            onClick={exportToExcel}
            className="flex items-center justify-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500/15 hover:dark:bg-emerald-500/25 border border-emerald-600 dark:border-emerald-500/40 text-slate-950 dark:text-emerald-400 hover:dark:text-emerald-300 text-xs font-mono font-bold rounded-lg transition cursor-pointer w-full md:w-auto"
          >
            <Download className="w-4 h-4" />
            <span>EXPORT WORKBOOK</span>
          </button>
        </div>
      </div>

      {/* 4. Logs Index HUD & Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between print:hidden">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition duration-200 font-mono"
            placeholder="Search report ID or title..."
          />
        </div>

        {/* Status Category Pills */}
        <div className="flex space-x-2 w-full md:w-auto overflow-x-auto">
          {["all", "Approved", "Pending Review", "Draft"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border capitalize transition cursor-pointer font-mono whitespace-nowrap ${
                statusFilter === status
                  ? "bg-cyan-500/10 text-cyan-400 border-cyan-400/40"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              {status === "all" ? "All Logs" : status}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Reports Table Grid (Normal layout view) */}
      <div className="glass-card rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden print:hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 font-mono text-xs">
            Querying index registries...
          </div>
        ) : filteredReports && filteredReports.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono">
              <thead>
                <tr className="bg-slate-100/50 dark:bg-slate-955/40 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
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
                    <td className="py-3.5 px-5 font-semibold text-slate-750 dark:text-slate-250">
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
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-slate-950 font-semibold rounded text-[10px] tracking-wide uppercase transition cursor-pointer border-none"
                        >
                          {approveMutation.isPending ? "Signing..." : "Approve"}
                        </button>
                      ) : report.status === "Pending Review" ? (
                        <span className="text-[10px] text-slate-500 font-mono inline-flex items-center space-x-1">
                          <Lock className="w-3 h-3" />
                          <span>Needs Supervisor</span>
                        </span>
                      ) : (
                        <button className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition bg-transparent border-none cursor-pointer">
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

      {/* 6. Printable Layout (ONLY visible in @media print) */}
      <div className="hidden print:block font-mono text-black bg-white p-8 space-y-6 w-full text-left">
        {/* Print Header */}
        <div className="border-b-2 border-black pb-4">
          <h1 className="text-2xl font-bold tracking-tight">RAKSHAK AI - SYSTEM SUMMARY REPORT</h1>
          <p className="text-xs text-slate-600 mt-1 uppercase font-bold">
            CONFIDENTIAL // CLASSIFIED STATE ARCHIVAL // DATE LOGGED: {new Date().toLocaleDateString()}
          </p>
        </div>

        {/* Section 1: Metrics */}
        <div>
          <h2 className="text-sm font-bold border-b border-black pb-1 uppercase tracking-wider mb-2">I. Operational Metrics Summary</h2>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p><span className="font-bold">Total Crime Database Records:</span> 1,248 Cases</p>
              <p><span className="font-bold">Investigation Solution Rate:</span> 71.3% (890 Solved)</p>
            </div>
            <div>
              <p><span className="font-bold">Active Monitored Hotspots:</span> 14 Hotspots</p>
              <p><span className="font-bold">AI Predictive Confidence Level:</span> {predictions?.overallModelConfidence || "89.2"}% accuracy</p>
            </div>
          </div>
        </div>

        {/* Section 2: Regional Sector Risks */}
        <div>
          <h2 className="text-sm font-bold border-b border-black pb-1 uppercase tracking-wider mb-2">II. Regional Sector Risks</h2>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-400 font-bold">
                <th className="py-2">Sector</th>
                <th className="py-2">Risk Level</th>
                <th className="py-2">AI Score</th>
                <th className="py-2">Leading Crime Type</th>
              </tr>
            </thead>
            <tbody>
              {(predictions?.sectors || [
                {"sector": "Sector 4 (Central)", "currentRisk": "High", "leadingCrime": "Assault", "aiScore": 87.5},
                {"sector": "Sector 9 (East)", "currentRisk": "Critical", "leadingCrime": "Narcotics", "aiScore": 92.1},
                {"sector": "Sector 12 (North)", "currentRisk": "Medium", "leadingCrime": "Burglary", "aiScore": 54.3},
                {"sector": "Sector 2 (South)", "currentRisk": "Low", "leadingCrime": "Cybercrime", "aiScore": 38.9}
              ]).map((sec: any) => (
                <tr key={sec.sector} className="border-b border-slate-200">
                  <td className="py-2">{sec.sector}</td>
                  <td className="py-2">{sec.currentRisk}</td>
                  <td className="py-2">{sec.aiScore}%</td>
                  <td className="py-2">{sec.leadingCrime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Section 3: Inferred Threats Alerts */}
        <div>
          <h2 className="text-sm font-bold border-b border-black pb-1 uppercase tracking-wider mb-2">III. ML emerging warnings</h2>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-400 font-bold">
                <th className="py-2">ID</th>
                <th className="py-2">Severity</th>
                <th className="py-2">Inferred Message Details</th>
              </tr>
            </thead>
            <tbody>
              {(predictions?.alerts || [
                {"id": "a1", "severity": "High", "message": "Assault risk surge projected for next Friday evening in Sector 4 (Central)"},
                {"id": "a2", "severity": "Medium", "message": "Spike in burglary projected near Sector 12 warehousing hubs"},
                {"id": "a3", "severity": "Critical", "message": "Cyber phishing campaigns trending upwards targeting elderly citizens"}
              ]).map((alt: any) => (
                <tr key={alt.id} className="border-b border-slate-200">
                  <td className="py-2">{alt.id}</td>
                  <td className="py-2">{alt.severity}</td>
                  <td className="py-2">{alt.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Print Sign-off Footer */}
        <div className="pt-12 flex justify-between items-end text-[10px] text-slate-500 mt-auto border-t border-black">
          <div>
            <p>REPORT FOOTPRINT CLEARANCE HASH: 0x9fA2ee40bF3132e</p>
            <p>RAKSHAK AI SECURITY MODULE SYSTEM COPY // DO NOT DISTRIBUTE</p>
          </div>
          <div className="text-right w-48 border-t border-black pt-2 uppercase font-bold text-center">
            Officer Signature Clear
          </div>
        </div>
      </div>
      
    </div>
  );
};
