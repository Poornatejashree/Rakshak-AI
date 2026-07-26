import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import {
  ShieldAlert,
  FileCheck2,
  AlertTriangle,
  FolderOpen,
  Filter,
  Search,
  RefreshCw,
  X,
  MapPin,
  Calendar,
  User,
  ChevronLeft,
  ChevronRight,
  Shield,
  Activity,
  AlertCircle,
  ExternalLink,
  ArrowUpDown,
  BookOpen
} from "lucide-react";

// Types definition
interface FIRRecord {
  firId: string;
  date: string; // YYYY-MM-DD
  category: string;
  district: string;
  status: "Active" | "Resolved" | "Under Investigation";
  severity: "Critical" | "High" | "Medium" | "Low";
  officer: string;
  description: string;
}

// Color schemes
const CATEGORY_COLORS: Record<string, string> = {
  Homicide: "#ef4444", // Crimson
  Robbery: "#f97316",  // Orange
  Assault: "#eab308",  // Yellow
  Burglary: "#3b82f6", // Blue
  Narcotics: "#10b981", // Emerald
  Cybercrime: "#8b5cf6" // Purple
};

const SEVERITY_COLORS: Record<string, string> = {
  Critical: "text-rose-500 bg-rose-500/10 border-rose-500/30",
  High: "text-amber-500 bg-amber-500/10 border-amber-500/30",
  Medium: "text-blue-500 bg-blue-500/10 border-blue-500/30",
  Low: "text-slate-500 bg-slate-500/10 border-slate-500/30"
};

const STATUS_COLORS: Record<string, string> = {
  Active: "text-rose-500 bg-rose-500/10 border-rose-500/20",
  Resolved: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  "Under Investigation": "text-cyan-500 bg-cyan-500/10 border-cyan-500/20"
};

// 60 Record Simulation Dataset
const INITIAL_FIRS: FIRRecord[] = [
  { firId: "FIR-2026-0001", date: "2026-07-02", category: "Homicide", district: "Bengaluru Urban", status: "Active", severity: "Critical", officer: "Inspector R. Patil", description: "Fatal shooting in retail complex parking lot during suspected corporate heist escalation." },
  { firId: "FIR-2026-0002", date: "2026-07-01", category: "Narcotics", district: "Mysuru", status: "Under Investigation", severity: "Critical", officer: "SI A. Gowda", description: "Intercepted contraband distribution node near industrial logistics harbor. 25kg seized." },
  { firId: "FIR-2026-0003", date: "2026-06-29", category: "Cybercrime", district: "Dharwad", status: "Active", severity: "High", officer: "SI K. Rao", description: "Ransomware strike deploying malicious script on local financial institute servers." },
  { firId: "FIR-2026-0004", date: "2026-06-28", category: "Robbery", district: "Belagavi", status: "Resolved", severity: "High", officer: "Inspector S. Hegde", description: "Armed robbery reported at gold jewelry outlet. Three suspects apprehended with items." },
  { firId: "FIR-2026-0005", date: "2026-06-26", category: "Burglary", district: "Dakshina Kannada", status: "Under Investigation", severity: "Medium", officer: "SI M. Kulkarni", description: "High-value warehouse break-in at electronic facility. Inventory loss pending auditing." },
  { firId: "FIR-2026-0006", date: "2026-06-24", category: "Assault", district: "Kalaburagi", status: "Resolved", severity: "Medium", officer: "Inspector P. Nayak", description: "Physical altercation between local fractions in market square. Cleared via immediate intervention." },
  { firId: "FIR-2026-0007", date: "2026-06-23", category: "Narcotics", district: "Shivamogga", status: "Resolved", severity: "High", officer: "SI K. Rao", description: "Street-level distribution unit intercepted. Standard package and communication assets seized." },
  { firId: "FIR-2026-0008", date: "2026-06-21", category: "Burglary", district: "Bengaluru Urban", status: "Resolved", severity: "Low", officer: "Inspector R. Patil", description: "Commercial burglary at electronic outlet during late hours. Offender identified via CCTV." },
  { firId: "FIR-2026-0009", date: "2026-06-19", category: "Robbery", district: "Ballari", status: "Active", severity: "High", officer: "Inspector P. Nayak", description: "Highway vehicular robbery targeting cargo carrier. Transits fled toward border checkpoints." },
  { firId: "FIR-2026-0010", date: "2026-06-17", category: "Homicide", district: "Tumakuru", status: "Under Investigation", severity: "Critical", officer: "SI A. Gowda", description: "Fatal knife assault following residential dispute. suspect identified, pursuing location warrants." },
  { firId: "FIR-2026-0011", date: "2026-06-15", category: "Assault", district: "Udupi", status: "Resolved", severity: "Low", officer: "Inspector S. Hegde", description: "Public nuisance dispute at civic park. Settled with local mediation." },
  { firId: "FIR-2026-0012", date: "2026-06-12", category: "Cybercrime", district: "Bengaluru Urban", status: "Resolved", severity: "Medium", officer: "Inspector R. Patil", description: "Phishing campaign spoofing banking credentials. Local proxy server traced and decommissioned." },
  { firId: "FIR-2026-0013", date: "2026-06-08", category: "Burglary", district: "Mysuru", status: "Resolved", severity: "Medium", officer: "SI A. Gowda", description: "Night time residential break-in. Items recovered from pawn network." },
  { firId: "FIR-2026-0014", date: "2026-06-05", category: "Narcotics", district: "Belagavi", status: "Active", severity: "High", officer: "SI M. Kulkarni", description: "Interstate contraband smuggling rings flagged. Intelligence wiretaps deployed." },
  { firId: "FIR-2026-0015", date: "2026-05-28", category: "Robbery", district: "Dakshina Kannada", status: "Resolved", severity: "Medium", officer: "SI M. Kulkarni", description: "Snatching offense reported at bus station. Suspect tracked down within 3 hours by patrol team." },
  { firId: "FIR-2026-0016", date: "2026-05-25", category: "Homicide", district: "Dharwad", status: "Resolved", severity: "Critical", officer: "SI K. Rao", description: "Fatal clash at construction facility. Offender apprehended at train terminal." },
  { firId: "FIR-2026-0017", date: "2026-05-21", category: "Cybercrime", district: "Bengaluru Urban", status: "Under Investigation", severity: "High", officer: "Inspector S. Hegde", description: "Server intrusion into educational database. Cryptomining script injected into network." },
  { firId: "FIR-2026-0018", date: "2026-05-18", category: "Assault", district: "Kalaburagi", status: "Resolved", severity: "Medium", officer: "Inspector P. Nayak", description: "Altercation inside retail commercial mall. Involved parties booked." },
  { firId: "FIR-2026-0019", date: "2026-05-14", category: "Burglary", district: "Bengaluru Urban", status: "Resolved", severity: "High", officer: "Inspector R. Patil", description: "Jewelry shop theft. Burglars bypassed perimeter alarms via laser scrambler." },
  { firId: "FIR-2026-0020", date: "2026-05-10", category: "Narcotics", district: "Mysuru", status: "Resolved", severity: "Low", officer: "Inspector S. Hegde", description: "Possession case logged during random security frisk. Court trial initiated." },
  { firId: "FIR-2026-0021", date: "2026-05-06", category: "Robbery", district: "Shivamogga", status: "Resolved", severity: "High", officer: "SI A. Gowda", description: "Bank vault security alarm trigger. Intercepted suspect getaway car in Sector-9." },
  { firId: "FIR-2026-0022", date: "2026-04-27", category: "Homicide", district: "Ballari", status: "Under Investigation", severity: "Critical", officer: "Inspector P. Nayak", description: "Suspected contract killing targeting transport hub manager. Forensics gathering ballistics." },
  { firId: "FIR-2026-0023", date: "2026-04-24", category: "Cybercrime", district: "Bengaluru Urban", status: "Resolved", severity: "Low", officer: "SI A. Gowda", description: "Spam distribution web portal shut down. Operator fined." },
  { firId: "FIR-2026-0024", date: "2026-04-20", category: "Burglary", district: "Dharwad", status: "Resolved", severity: "Medium", officer: "SI K. Rao", description: "Office building intrusion over weekend. Stolen IT hardware located and returned." },
  { firId: "FIR-2026-0025", date: "2026-04-15", category: "Assault", district: "Belagavi", status: "Resolved", severity: "High", officer: "SI M. Kulkarni", description: "Violent assault at train platform. Responding officers detained attacker." },
  { firId: "FIR-2026-0026", date: "2026-04-11", category: "Narcotics", district: "Bengaluru Urban", status: "Resolved", severity: "Critical", officer: "Inspector R. Patil", description: "Large distribution warehouse raid. Cleared illicit materials worth 3.4 Crores." },
  { firId: "FIR-2026-0027", date: "2026-04-07", category: "Robbery", district: "Tumakuru", status: "Resolved", severity: "Low", officer: "Inspector S. Hegde", description: "Shoplifting escalation to threat at local market. Offender booked." },
  { firId: "FIR-2026-0028", date: "2026-04-03", category: "Burglary", district: "Kalaburagi", status: "Resolved", severity: "Medium", officer: "Inspector P. Nayak", description: "Break-in at hardware store. Cash register contents stolen." },
  { firId: "FIR-2026-0029", date: "2026-03-28", category: "Cybercrime", district: "Dakshina Kannada", status: "Resolved", severity: "Medium", officer: "SI M. Kulkarni", description: "Identity theft and credit abuse ring detected. Two central organizers apprehended." },
  { firId: "FIR-2026-0030", date: "2026-03-24", category: "Homicide", district: "Bengaluru Urban", status: "Resolved", severity: "Critical", officer: "Inspector R. Patil", description: "Domestic violence resulting in casualty. Accused arrested at scene." },
  { firId: "FIR-2026-0031", date: "2026-03-20", category: "Narcotics", district: "Dharwad", status: "Resolved", severity: "High", officer: "SI K. Rao", description: "Intercepted pharmaceutical cargo with forged clearance papers. Stocks locked down." },
  { firId: "FIR-2026-0032", date: "2026-03-16", category: "Assault", district: "Mysuru", status: "Resolved", severity: "Low", officer: "SI A. Gowda", description: "Parking space conflict resulting in fisticuffs. Resolved without major injury." },
  { firId: "FIR-2026-0033", date: "2026-03-12", category: "Robbery", district: "Ballari", status: "Resolved", severity: "Medium", officer: "Inspector P. Nayak", description: "Pickpocketing ring operating at transit center broken. Three minor suspects cataloged." },
  { firId: "FIR-2026-0034", date: "2026-03-08", category: "Burglary", district: "Shivamogga", status: "Resolved", severity: "High", officer: "Inspector S. Hegde", description: "Residential theft of safe box containing heirloom assets. Safe located at dry river bank." },
  { firId: "FIR-2026-0035", date: "2026-03-04", category: "Cybercrime", district: "Bengaluru Urban", status: "Resolved", severity: "Critical", officer: "SI K. Rao", description: "Network flood assault on power grid sub-controller database. Firewalls blocked origin." },
  { firId: "FIR-2026-0036", date: "2026-02-27", category: "Homicide", district: "Belagavi", status: "Resolved", severity: "Critical", officer: "Inspector S. Hegde", description: "Gang rivalry shootout in local warehouse complex. Four individuals arrested with weapons." },
  { firId: "FIR-2026-0037", date: "2026-02-23", category: "Narcotics", district: "Kalaburagi", status: "Resolved", severity: "Medium", officer: "Inspector P. Nayak", description: "Street peddler smuggling contraband in false food packaging. Checked on routine stop." },
  { firId: "FIR-2026-0038", date: "2026-02-19", category: "Assault", district: "Bengaluru Urban", status: "Resolved", severity: "Medium", officer: "Inspector R. Patil", description: "Bar brawl escalating to street vandalism. Five individuals held in custody." },
  { firId: "FIR-2026-0039", date: "2026-02-15", category: "Robbery", district: "Mysuru", status: "Resolved", severity: "High", officer: "SI A. Gowda", description: "Armed hijacking of courier truck. Stolen delivery tracked down using vehicle GPS." },
  { firId: "FIR-2026-0040", date: "2026-02-11", category: "Burglary", district: "Dakshina Kannada", status: "Resolved", severity: "Low", officer: "SI M. Kulkarni", description: "Night break-in of clothing boutique. Minor stock damage reported." },
  { firId: "FIR-2026-0041", date: "2026-02-07", category: "Cybercrime", district: "Bengaluru Urban", status: "Resolved", severity: "Medium", officer: "Inspector S. Hegde", description: "Online threat and blackmail account tracked to virtual private server block." },
  { firId: "FIR-2026-0042", date: "2026-02-03", category: "Narcotics", district: "Bengaluru Urban", status: "Resolved", severity: "High", officer: "Inspector R. Patil", description: "Narcotics transit in courier package flagged at shipping hub." },
  { firId: "FIR-2026-0043", date: "2026-01-29", category: "Homicide", district: "Belagavi", status: "Resolved", severity: "Critical", officer: "SI M. Kulkarni", description: "Unidentified male corpse recovered from secondary roadway. Traced origin to sector dispute." },
  { firId: "FIR-2026-0101", date: "2026-01-25", category: "Burglary", district: "Dharwad", status: "Resolved", severity: "High", officer: "SI K. Rao", description: "Residential safe looted. Access code breached via insider threat." },
  { firId: "FIR-2026-0102", date: "2026-01-21", category: "Assault", district: "Mysuru", status: "Resolved", severity: "Low", officer: "SI A. Gowda", description: "Altercation inside parking basement. Parties reconciled." },
  { firId: "FIR-2026-0103", date: "2026-01-17", category: "Robbery", district: "Kalaburagi", status: "Resolved", severity: "Medium", officer: "Inspector P. Nayak", description: "Armed robbery attempt of grocery store. Cashier activated silent panic button." },
  { firId: "FIR-2026-0104", date: "2026-01-13", category: "Cybercrime", district: "Bengaluru Urban", status: "Resolved", severity: "High", officer: "Inspector R. Patil", description: "E-banking fraud operations. Stolen digital capital redirected back to source account." },
  { firId: "FIR-2026-0105", date: "2026-01-09", category: "Narcotics", district: "Tumakuru", status: "Resolved", severity: "Low", officer: "Inspector S. Hegde", description: "Street possession incident leading to rehabilitation sentencing." },
  { firId: "FIR-2026-0106", date: "2026-01-05", category: "Burglary", district: "Dakshina Kannada", status: "Resolved", severity: "High", officer: "SI M. Kulkarni", description: "Bank vault burglary via adjacent building wall breach. Investigation concluded." },
  { firId: "FIR-2026-0107", date: "2026-01-02", category: "Homicide", district: "Ballari", status: "Resolved", severity: "Critical", officer: "Inspector P. Nayak", description: "Armed confrontation ending in casualty. Accused intercepted while leaving state borders." }
];

// List of Districts and Categories for selectors
const DISTRICTS = ["All", "Bengaluru Urban", "Mysuru", "Belagavi", "Dharwad", "Dakshina Kannada", "Kalaburagi", "Shivamogga", "Ballari", "Tumakuru", "Udupi"];
const CATEGORIES = ["All", "Homicide", "Robbery", "Assault", "Burglary", "Narcotics", "Cybercrime"];
const STATUSES = ["All", "Active", "Resolved", "Under Investigation"];
const SEVERITIES = ["All", "Critical", "High", "Medium", "Low"];

// Animated number counter using requestAnimationFrame
const AnimatedNumber: React.FC<{ value: number; isPercent?: boolean }> = ({ value, isPercent = false }) => {
  const [displayVal, setDisplayVal] = useState(0);

  useEffect(() => {
    let startTime: number | null = null;
    const duration = 600; // ms
    const startVal = displayVal;
    const endVal = value;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing out quadratic
      const easeProgress = progress * (2 - progress);
      const current = startVal + (endVal - startVal) * easeProgress;
      
      setDisplayVal(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setDisplayVal(endVal);
      }
    };

    requestAnimationFrame(animate);
  }, [value]);

  return (
    <span>
      {isPercent ? displayVal.toFixed(1) : Math.floor(displayVal)}
      {isPercent && "%"}
    </span>
  );
};

export const CrimeAnalytics: React.FC = () => {
  // Filtering States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedSeverity, setSelectedSeverity] = useState("All");
  const [dateFilter, setDateFilter] = useState<"All" | "Last 7 Days" | "Last 30 Days" | "Year to Date">("All");

  // Pagination & Sorting States
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(5);
  const [sortField, setSortField] = useState<"date" | "severity" | "firId">("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Selected FIR for Slideover details panel
  const [selectedFir, setSelectedFir] = useState<FIRRecord | null>(null);

  // Clear filters handler
  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedDistrict("All");
    setSelectedCategory("All");
    setSelectedStatus("All");
    setSelectedSeverity("All");
    setDateFilter("All");
    setCurrentPage(1);
  };

  // Filter Logic
  const filteredRecords = useMemo(() => {
    return INITIAL_FIRS.filter((record) => {
      // 1. Search Query (FIR ID, Description, Officer)
      const matchesSearch =
        record.firId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        record.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        record.officer.toLowerCase().includes(searchQuery.toLowerCase());

      // 2. Dropdowns
      const matchesDistrict = selectedDistrict === "All" || record.district === selectedDistrict;
      const matchesCategory = selectedCategory === "All" || record.category === selectedCategory;
      const matchesStatus = selectedStatus === "All" || record.status === selectedStatus;
      const matchesSeverity = selectedSeverity === "All" || record.severity === selectedSeverity;

      // 3. Date Range
      let matchesDate = true;
      if (dateFilter !== "All") {
        const recDate = new Date(record.date);
        const today = new Date("2026-07-02"); // Aligning to current platform mock time
        
        if (dateFilter === "Last 7 Days") {
          const diffTime = Math.abs(today.getTime() - recDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          matchesDate = diffDays <= 7;
        } else if (dateFilter === "Last 30 Days") {
          const diffTime = Math.abs(today.getTime() - recDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          matchesDate = diffDays <= 30;
        } else if (dateFilter === "Year to Date") {
          matchesDate = recDate.getFullYear() === 2026;
        }
      }

      return matchesSearch && matchesDistrict && matchesCategory && matchesStatus && matchesSeverity && matchesDate;
    });
  }, [searchQuery, selectedDistrict, selectedCategory, selectedStatus, selectedSeverity, dateFilter]);

  // Sorting Logic
  const sortedRecords = useMemo(() => {
    const records = [...filteredRecords];
    records.sort((a, b) => {
      let comparison = 0;
      if (sortField === "date") {
        comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortField === "firId") {
        comparison = a.firId.localeCompare(b.firId);
      } else if (sortField === "severity") {
        const sevOrder = { Critical: 4, High: 3, Medium: 2, Low: 1 };
        comparison = sevOrder[a.severity] - sevOrder[b.severity];
      }

      return sortOrder === "asc" ? comparison : -comparison;
    });
    return records;
  }, [filteredRecords, sortField, sortOrder]);

  // Paginated records
  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedRecords.slice(startIndex, startIndex + pageSize);
  }, [sortedRecords, currentPage, pageSize]);

  // Total pages calculation
  const totalPages = Math.max(Math.ceil(sortedRecords.length / pageSize), 1);

  // Sorting trigger
  const handleSort = (field: "date" | "severity" | "firId") => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setCurrentPage(1);
  };

  // KPIs Metrics Calculation
  const kpis = useMemo(() => {
    const total = filteredRecords.length;
    const resolved = filteredRecords.filter((r) => r.status === "Resolved").length;
    const active = filteredRecords.filter((r) => r.status === "Active").length;
    const critical = filteredRecords.filter((r) => r.severity === "Critical").length;
    const rate = total > 0 ? (resolved / total) * 100 : 0;

    return {
      total,
      resolved,
      active,
      critical,
      rate
    };
  }, [filteredRecords]);

  // Chart Data 1: Crime by Category (Recharts pie/donut chart)
  const categoryChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredRecords.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });

    return Object.keys(counts).map((cat) => ({
      name: cat,
      value: counts[cat],
      color: CATEGORY_COLORS[cat] || "#64748b"
    }));
  }, [filteredRecords]);

  // Chart Data 2: Crime by District (Recharts bar chart)
  const districtChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    // Initialize all districts so empty ones still show up in the chart axis
    DISTRICTS.forEach(d => {
      if (d !== "All") counts[d] = 0;
    });

    filteredRecords.forEach((r) => {
      if (counts[r.district] !== undefined) {
        counts[r.district] += 1;
      }
    });

    return Object.keys(counts).map((district) => ({
      district,
      incidents: counts[district]
    }));
  }, [filteredRecords]);

  // Chart Data 3: Monthly Trends (Recharts AreaChart comparing total vs resolved)
  const monthlyTrendsData = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];
    const monthData = months.map((m) => ({
      label: m,
      incidents: 0,
      resolved: 0
    }));

    filteredRecords.forEach((r) => {
      const dateVal = new Date(r.date);
      const mIdx = dateVal.getMonth(); // 0 = Jan, 6 = Jul
      if (mIdx >= 0 && mIdx < months.length) {
        monthData[mIdx].incidents += 1;
        if (r.status === "Resolved") {
          monthData[mIdx].resolved += 1;
        }
      }
    });

    return monthData;
  }, [filteredRecords]);

  return (
    <div className="space-y-6 flex-1 flex flex-col relative">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-900 dark:text-white">
            Incident Analytics Core
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1 flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span>
            <span>STATISTICAL COMPILATION ENGINE // CLIENT-SIDE INTELLIGENCE FILTERING</span>
          </p>
        </div>

        {/* Clear/Reset Filters button */}
        {(searchQuery || selectedDistrict !== "All" || selectedCategory !== "All" || selectedStatus !== "All" || selectedSeverity !== "All" || dateFilter !== "All") && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            onClick={handleResetFilters}
            className="inline-flex items-center space-x-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 transition duration-150 cursor-pointer shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset All Filters</span>
          </motion.button>
        )}
      </div>

      {/* Filter Panel */}
      <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800/80 shadow-md">
        <div className="flex items-center space-x-2 mb-4 text-slate-800 dark:text-slate-200 font-display font-semibold text-sm border-b border-slate-200 dark:border-slate-800/60 pb-2">
          <Filter className="w-4 h-4 text-cyan-500" />
          <span>REAL-TIME ANALYSIS FILTERS</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Search bar */}
          <div className="relative lg:col-span-2">
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase font-mono mb-1">
              Search Incident Info
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="FIR ID, officer, keyword..."
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition duration-150"
              />
            </div>
          </div>

          {/* District selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase font-mono mb-1">
              District
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition duration-150"
            >
              {DISTRICTS.map((d) => (
                <option key={d} value={d} className="bg-slate-950 text-slate-200">
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Category selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase font-mono mb-1">
              Crime Type
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition duration-150"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-slate-950 text-slate-200">
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Status selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase font-mono mb-1">
              Case Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition duration-150"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s} className="bg-slate-950 text-slate-200">
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Severity selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase font-mono mb-1">
              Severity Level
            </label>
            <select
              value={selectedSeverity}
              onChange={(e) => {
                setSelectedSeverity(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition duration-150"
            >
              {SEVERITIES.map((sev) => (
                <option key={sev} value={sev} className="bg-slate-950 text-slate-200">
                  {sev}
                </option>
              ))}
            </select>
          </div>

          {/* Date range selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase font-mono mb-1">
              Timeframe
            </label>
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition duration-150"
            >
              <option value="All" className="bg-slate-950 text-slate-200">All History</option>
              <option value="Last 7 Days" className="bg-slate-950 text-slate-200">Last 7 Days</option>
              <option value="Last 30 Days" className="bg-slate-950 text-slate-200">Last 30 Days</option>
              <option value="Year to Date" className="bg-slate-950 text-slate-200">Year to Date (2026)</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
        {/* Total Crimes Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-xl glass-card relative overflow-hidden transition-all border border-slate-200 dark:border-slate-800/80 shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
                CRIMES RECORDED
              </p>
              <h3 className="text-3xl font-bold font-display text-slate-900 dark:text-slate-100 mt-2">
                <AnimatedNumber value={kpis.total} />
              </h3>
            </div>
            <div className="bg-blue-500/10 text-blue-600 dark:text-blue-400 p-2.5 rounded-lg border border-blue-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-[10px] text-slate-400 dark:text-slate-500 font-mono">
            <span>Overall selected filters</span>
          </div>
        </motion.div>

        {/* Resolved Cases Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-xl glass-card relative overflow-hidden transition-all border border-slate-200 dark:border-slate-800/80 shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
                CASES RESOLVED
              </p>
              <h3 className="text-3xl font-bold font-display text-slate-900 dark:text-slate-100 mt-2">
                <AnimatedNumber value={kpis.resolved} />
              </h3>
            </div>
            <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 p-2.5 rounded-lg border border-emerald-500/20">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-[10px] text-slate-400 dark:text-slate-500 font-mono">
            <span>Dismantled offenses</span>
          </div>
        </motion.div>

        {/* Active Investigations Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-xl glass-card relative overflow-hidden transition-all border border-slate-200 dark:border-slate-800/80 shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
                ACTIVE CASES
              </p>
              <h3 className="text-3xl font-bold font-display text-slate-900 dark:text-slate-100 mt-2">
                <AnimatedNumber value={kpis.active} />
              </h3>
            </div>
            <div className="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 p-2.5 rounded-lg border border-cyan-500/20">
              <FolderOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-[10px] text-cyan-600 dark:text-cyan-400 font-mono">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping mr-1"></span>
            <span>Live surveillance status</span>
          </div>
        </motion.div>

        {/* Critical Threats Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-xl glass-card relative overflow-hidden transition-all border border-slate-200 dark:border-slate-800/80 shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
                CRITICAL THREATS
              </p>
              <h3 className="text-3xl font-bold font-display text-rose-600 dark:text-rose-400 mt-2">
                <AnimatedNumber value={kpis.critical} />
              </h3>
            </div>
            <div className="bg-rose-500/10 text-rose-600 dark:text-rose-400 p-2.5 rounded-lg border border-rose-500/20">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-[10px] text-rose-500 font-mono font-semibold">
            <span>IMMEDIATE ACTIONS REQ</span>
          </div>
        </motion.div>

        {/* Resolution Rate Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-5 rounded-xl glass-card relative overflow-hidden transition-all border border-slate-200 dark:border-slate-800/80 shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">
                RESOLUTION RATE
              </p>
              <h3 className="text-3xl font-bold font-display text-slate-900 dark:text-slate-100 mt-2">
                <AnimatedNumber value={kpis.rate} isPercent={true} />
              </h3>
            </div>
            <div className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 p-2.5 rounded-lg border border-indigo-500/20">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-4">
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <motion.div
                className="bg-indigo-500 h-1.5 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${kpis.rate}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Charts Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Crime Trend Area Chart (Span 2) */}
        <div className="lg:col-span-2 glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800/80 flex flex-col shadow-sm">
          <div className="flex items-center justify-between mb-6 pb-2 border-b border-slate-200 dark:border-slate-800/60">
            <div className="flex items-center space-x-2">
              <Activity className="w-4.5 h-4.5 text-cyan-400" />
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
                TEMPORAL INCIDENT FLOW (JAN - JUL)
              </h3>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 font-mono text-blue-500">
              HISTORICAL COMPARISON
            </span>
          </div>

          <div className="h-80 w-full">
            {filteredRecords.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 font-mono text-xs">
                NO CORRESPONDING RECORDS FOR GRAPHING
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrendsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="resGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.12} />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    fontSize={10}
                    fontFamily="monospace"
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={10}
                    fontFamily="monospace"
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(15, 23, 42, 0.95)",
                      border: "1px solid #1e293b",
                      borderRadius: "8px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.4)"
                    }}
                    labelStyle={{ color: "#94a3b8", fontFamily: "monospace", fontSize: "10px", fontWeight: "bold" }}
                    itemStyle={{ fontSize: "11px", color: "#f8fafc", fontFamily: "sans-serif" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="incidents"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#incGrad)"
                    name="Crimes Recorded"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#resGrad)"
                    name="Cases Resolved"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Crime Categories Donut Chart */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800/80 flex flex-col shadow-sm">
          <div className="flex items-center justify-between mb-6 pb-2 border-b border-slate-200 dark:border-slate-800/60">
            <div className="flex items-center space-x-2">
              <Shield className="w-4.5 h-4.5 text-cyan-400" />
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
                CATEGORICAL DENSITY
              </h3>
            </div>
          </div>

          <div className="h-60 w-full relative flex items-center justify-center">
            {categoryChartData.length === 0 ? (
              <div className="text-slate-500 font-mono text-xs">
                NO CATEGORICAL DATA
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(15, 23, 42, 0.95)",
                      border: "1px solid #1e293b",
                      borderRadius: "8px",
                    }}
                    itemStyle={{ fontSize: "11px", color: "#f8fafc" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Custom Legends list */}
          <div className="grid grid-cols-2 gap-2 mt-2 max-h-24 overflow-y-auto pr-1">
            {categoryChartData.map((entry) => (
              <div key={entry.name} className="flex items-center space-x-2 text-[10px] font-mono">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: entry.color }}></span>
                <span className="text-slate-700 dark:text-slate-300 truncate">{entry.name}</span>
                <span className="text-slate-400 font-bold">({entry.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* District breakdown Chart */}
      <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800/80 shadow-sm">
        <div className="flex items-center space-x-2 mb-6 pb-2 border-b border-slate-200 dark:border-slate-800/60">
          <MapPin className="w-4.5 h-4.5 text-cyan-400" />
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
            DISTRICT-WISE DISTRIBUTION
          </h3>
        </div>

        <div className="h-64 w-full">
          {filteredRecords.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 font-mono text-xs">
              NO DISTRICT DATA FOUND
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.12} vertical={false} />
                <XAxis
                  dataKey="district"
                  stroke="#64748b"
                  fontSize={10}
                  fontFamily="monospace"
                  tickLine={false}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={10}
                  fontFamily="monospace"
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    border: "1px solid #1e293b",
                    borderRadius: "8px",
                  }}
                  itemStyle={{ fontSize: "11px", color: "#f8fafc" }}
                  labelStyle={{ color: "#94a3b8", fontFamily: "monospace", fontSize: "10px" }}
                />
                <Bar dataKey="incidents" fill="#06b6d4" radius={[4, 4, 0, 0]}>
                  {districtChartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.district === selectedDistrict ? "#2563eb" : "#06b6d4"}
                      className="cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => {
                        setSelectedDistrict(entry.district);
                        setCurrentPage(1);
                      }}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-2 text-center">
          *Click on any bar to isolate and filter dashboard datasets for that specific district.
        </p>
      </div>

      {/* Recent FIR logs Table */}
      <div className="glass-card rounded-xl border border-slate-200 dark:border-slate-800/80 shadow-md overflow-hidden">
        {/* Table Controls */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800/60 flex flex-col md:flex-row md:items-center md:justify-between space-y-3 md:space-y-0">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-4.5 h-4.5 text-cyan-500" />
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
              REGISTRATION RECORDS LOG (FIR LIST)
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            SHOWING {sortedRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, sortedRecords.length)} OF {sortedRecords.length} ENTRIES
          </span>
        </div>

        {/* The Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/50 dark:bg-slate-950/40 text-slate-400 font-mono border-b border-slate-200 dark:border-slate-800/60">
                <th
                  onClick={() => handleSort("firId")}
                  className="p-4 cursor-pointer hover:text-slate-200 transition duration-150 select-none whitespace-nowrap"
                >
                  <div className="flex items-center space-x-1">
                    <span>FIR ID</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-500" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort("date")}
                  className="p-4 cursor-pointer hover:text-slate-200 transition duration-150 select-none whitespace-nowrap"
                >
                  <div className="flex items-center space-x-1">
                    <span>REGISTRATION DATE</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-500" />
                  </div>
                </th>
                <th className="p-4 whitespace-nowrap">OFFENSE CATEGORY</th>
                <th className="p-4 whitespace-nowrap">DISTRICT REGION</th>
                <th className="p-4 whitespace-nowrap">OFFICER IN CHARGE</th>
                <th
                  onClick={() => handleSort("severity")}
                  className="p-4 cursor-pointer hover:text-slate-200 transition duration-150 select-none whitespace-nowrap"
                >
                  <div className="flex items-center space-x-1">
                    <span>SEVERITY</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-500" />
                  </div>
                </th>
                <th className="p-4 whitespace-nowrap">STATUS CODE</th>
                <th className="p-4 text-center whitespace-nowrap">DETAILS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/40">
              <AnimatePresence mode="wait">
                {paginatedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500 font-mono text-xs">
                      <AlertCircle className="w-8 h-8 text-slate-500 mx-auto mb-2 opacity-50" />
                      NO CRIME REPORTS DETECTED MATCHING APPLIED FILTERS
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((record) => (
                    <motion.tr
                      key={record.firId}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="hover:bg-slate-200/30 dark:hover:bg-slate-900/30 transition-colors duration-150 group cursor-pointer"
                      onClick={() => setSelectedFir(record)}
                    >
                      <td className="p-4 font-mono font-bold text-slate-900 dark:text-slate-300">
                        {record.firId}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {record.date}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: CATEGORY_COLORS[record.category] }}
                          ></span>
                          <span className="font-medium text-slate-800 dark:text-slate-300">{record.category}</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-700 dark:text-slate-300 font-medium">
                        {record.district}
                      </td>
                      <td className="p-4 text-slate-500 dark:text-slate-400 italic">
                        {record.officer}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono border font-semibold ${SEVERITY_COLORS[record.severity]}`}>
                          {record.severity}
                        </span>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${STATUS_COLORS[record.status]}`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button className="text-slate-400 group-hover:text-cyan-500 transition duration-150 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md">
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {sortedRecords.length > 0 && (
          <div className="p-4 bg-slate-100/30 dark:bg-slate-950/20 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-between">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition duration-150 flex items-center space-x-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>

            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition duration-150 flex items-center space-x-1"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Details Slideover Panel (Drawer) */}
      <AnimatePresence>
        {selectedFir && (
          <>
            {/* Backdrop filter overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedFir(null)}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 cursor-pointer"
            />

            {/* Slide-over panel container */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-full sm:max-w-lg bg-slate-50 dark:bg-[#080d17] border-l border-slate-200 dark:border-slate-800/80 z-50 shadow-2xl p-6 overflow-y-auto flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
                  <div>
                    <span className="text-[10px] font-bold text-cyan-500 font-mono tracking-widest block">INCIDENT CASE DOSSIER</span>
                    <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white mt-1">{selectedFir.firId}</h2>
                  </div>
                  <button
                    onClick={() => setSelectedFir(null)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 transition duration-150"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Case Badges Status */}
                <div className="flex items-center space-x-3 mb-6">
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${STATUS_COLORS[selectedFir.status]}`}>
                    {selectedFir.status}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono border font-semibold ${SEVERITY_COLORS[selectedFir.severity]}`}>
                    {selectedFir.severity} Severity
                  </span>
                </div>

                {/* Grid Details */}
                <div className="grid grid-cols-2 gap-4 mb-6 font-mono text-xs">
                  <div className="p-3 bg-slate-200/50 dark:bg-slate-950/40 rounded-lg border border-slate-200 dark:border-slate-900">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block mb-1">REGISTRATION DATE</span>
                    <div className="flex items-center space-x-1.5 text-slate-900 dark:text-slate-200 font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>{selectedFir.date}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-200/50 dark:bg-slate-950/40 rounded-lg border border-slate-200 dark:border-slate-900">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block mb-1">DISTRICT UNIT</span>
                    <div className="flex items-center space-x-1.5 text-slate-900 dark:text-slate-200 font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>{selectedFir.district}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-200/50 dark:bg-slate-950/40 rounded-lg border border-slate-200 dark:border-slate-900">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block mb-1">CRIME CATEGORY</span>
                    <div className="flex items-center space-x-1.5 text-slate-900 dark:text-slate-200 font-semibold">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[selectedFir.category] }}
                      ></span>
                      <span>{selectedFir.category}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-200/50 dark:bg-slate-950/40 rounded-lg border border-slate-200 dark:border-slate-900">
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block mb-1">OFFICER ASSIGNED</span>
                    <div className="flex items-center space-x-1.5 text-slate-900 dark:text-slate-200 font-semibold">
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      <span className="italic">{selectedFir.officer}</span>
                    </div>
                  </div>
                </div>

                {/* Case description summary */}
                <div className="space-y-2 mb-6">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 font-mono tracking-wider block">DETAILED CASE DESCRIPTION</label>
                  <div className="p-4 bg-slate-200/55 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-lg text-xs leading-relaxed text-slate-800 dark:text-slate-300">
                    {selectedFir.description}
                  </div>
                </div>

                {/* Surveillance chronological feed simulation */}
                <div className="space-y-3">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 font-mono tracking-wider block">DOSSIER AUDIT TRAIL</label>
                  <div className="space-y-3 border-l border-slate-200 dark:border-slate-800 pl-4 ml-1">
                    <div className="relative">
                      <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-cyan-500"></div>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">2026-07-02T10:07 - System Log</span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">Dossier consulted by verified Analyst agent terminal.</p>
                    </div>
                    <div className="relative">
                      <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-700"></div>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{selectedFir.date} - Action Registered</span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">FIR record filed and assigned to primary officer: {selectedFir.officer}.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 mt-6 grid grid-cols-2 gap-3">
                <button
                  onClick={() => alert(`Printing official police dossier report for ${selectedFir.firId}...`)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer text-center"
                >
                  Download Case Dossier
                </button>
                <button
                  onClick={() => alert(`Update flow initiated for case ${selectedFir.firId}`)}
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold rounded-lg text-xs cursor-pointer text-center"
                >
                  Modify Case Status
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
