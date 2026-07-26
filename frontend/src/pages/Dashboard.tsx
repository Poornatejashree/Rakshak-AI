import React, { lazy, Suspense, useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import {
  AlertTriangle,
  TrendingUp,
  MapPin,
  Users,
  Clock,
  Shield,
  Activity,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  RefreshCw,
  Map,
  Zap,
  Filter,
  MoreHorizontal,
  Search,
  FileSpreadsheet,
  Globe as GlobeIcon,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/ui/Select";
import { Skeleton } from "../components/ui/Skeleton";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "../components/ui/Tooltip";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuSeparator } from "../components/ui/DropdownMenu";

const IncidentGlobe = lazy(() => import("../components/dashboard/IncidentGlobe").then((module) => ({ default: module.IncidentGlobe })));

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ReactNode;
  iconColor: string;
  bgColor: string;
  trend?: "up" | "down" | "neutral";
  loading?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  changeLabel,
  icon,
  iconColor,
  bgColor,
  trend = "neutral",
  loading = false,
}) => {
  if (loading) {
    return (
      <Card className="bg-slate-900/50 border-slate-800">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-8 w-1/2" />
            </div>
            <Skeleton className="w-12 h-12 rounded-xl" />
          </div>
          <Skeleton className="mt-4 h-3 w-1/4" />
        </CardContent>
      </Card>
    );
  }

  const TrendIcon = trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : Minus;
  const trendColor = trend === "up" ? "text-emerald-400" : trend === "down" ? "text-rose-400" : "text-slate-500";

  return (
    <Card className="bg-slate-900/50 border-slate-800 hover:border-sky-500/30 transition-all duration-300">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1">{title}</p>
            <p className="text-2xl font-display font-bold text-slate-100 truncate">{value}</p>
            {change !== undefined && changeLabel && (
              <div className="flex items-center gap-1 mt-2">
                <TrendIcon className={`w-3 h-3 ${trendColor}`} />
                <span className={`text-sm font-medium font-mono ${trendColor}`}>
                  {trend === "up" ? "+" : trend === "down" ? "" : "±"}{change}%
                </span>
                <span className="text-[10px] text-slate-500 font-mono">{changeLabel}</span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-xl ${bgColor} flex-shrink-0`}>
            <div className={`text-2xl ${iconColor}`}>{icon}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

interface IncidentRow {
  id: string;
  type: string;
  location: string;
  coordinates?: [number, number];
  description?: string;
  severity: "critical" | "high" | "medium" | "low";
  status: "active" | "investigating" | "resolved" | "pending";
  time: string;
  assignedTo?: string;
}

interface HotspotData {
  id: string;
  name: string;
  riskScore: number;
  incidents: number;
  trend: "up" | "down" | "stable";
  coordinates: [number, number];
}

const mockIncidents: IncidentRow[] = [
  { id: "INC-2024-0892", type: "Armed Robbery", location: "Bengaluru Urban Sector 7", coordinates: [77.5946, 12.9716], severity: "critical", status: "active", time: "2 min ago", assignedTo: "Det. Sarah Chen", description: "Rapid armed robbery response in the downtown core." },
  { id: "INC-2024-0891", type: "Drug Trafficking", location: "Mangaluru Harbor District", coordinates: [74.8560, 12.9141], severity: "high", status: "investigating", time: "15 min ago", assignedTo: "Agent M. Rodriguez", description: "Ongoing maritime narcotics interdiction near the port." },
  { id: "INC-2024-0890", type: "Cybercrime", location: "Mysuru Tech Zone", coordinates: [76.6394, 12.2958], severity: "high", status: "active", time: "42 min ago", assignedTo: "Cyber Unit Alpha", description: "High-priority fraud and intrusion investigation." },
  { id: "INC-2024-0889", type: "Assault", location: "Shivamogga Sector", coordinates: [75.5681, 13.9299], severity: "medium", status: "pending", time: "1 hour ago", description: "Field officers are en route to the incident scene." },
  { id: "INC-2024-0888", type: "Burglary", location: "Tumakuru Zone 4", coordinates: [77.1010, 13.3409], severity: "medium", status: "resolved", time: "2 hours ago", assignedTo: "Officer J. Park", description: "Suspect apprehended after perimeter sweep." },
  { id: "INC-2024-0887", type: "Fraud", location: "Belagavi Base", coordinates: [74.4977, 15.8497], severity: "low", status: "resolved", time: "3 hours ago", assignedTo: "Det. K. Williams", description: "Case closed with minimal risk to civilians." },
];

const mockHotspots: HotspotData[] = [
  { id: "HS-001", name: "Bengaluru Urban Sector", riskScore: 94, incidents: 23, trend: "up", coordinates: [77.5946, 12.9716] },
  { id: "HS-002", name: "Mangaluru Port Zone", riskScore: 87, incidents: 18, trend: "up", coordinates: [74.8560, 12.9141] },
  { id: "HS-003", name: "Mysuru Hub", riskScore: 82, incidents: 15, trend: "stable", coordinates: [76.6394, 12.2958] },
  { id: "HS-004", name: "Belagavi Sector", riskScore: 76, incidents: 12, trend: "down", coordinates: [74.4977, 15.8497] },
  { id: "HS-005", name: "Dharwad Center", riskScore: 71, incidents: 9, trend: "down", coordinates: [75.0078, 15.4589] },
];

const severityConfig = {
  critical: { label: "CRITICAL", color: "bg-rose-500/10 text-rose-400 border-rose-500/30", icon: <AlertTriangle className="w-3 h-3 text-rose-400" /> },
  high: { label: "HIGH", color: "bg-amber-500/10 text-amber-400 border-amber-500/30", icon: <Zap className="w-3 h-3 text-amber-400" /> },
  medium: { label: "MEDIUM", color: "bg-sky-500/10 text-sky-400 border-sky-500/30", icon: <MapPin className="w-3 h-3 text-sky-400" /> },
  low: { label: "LOW", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", icon: <Shield className="w-3 h-3 text-emerald-400" /> },
};

const statusConfig = {
  active: { label: "ACTIVE", color: "bg-rose-500", pulse: true },
  investigating: { label: "INVESTIGATING", color: "bg-amber-500", pulse: false },
  pending: { label: "PENDING", color: "bg-sky-500", pulse: false },
  resolved: { label: "RESOLVED", color: "bg-emerald-500", pulse: false },
};

export const Dashboard: React.FC = () => {
  useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("24h");
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIncident, setSelectedIncident] = useState<IncidentRow | null>(null);

  const handleIncidentSelect = useCallback((incident: any | null) => {
    setSelectedIncident(incident as IncidentRow | null);
  }, []);

  // Simulate loading
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const filteredIncidents = mockIncidents.filter((incident) => {
    const matchesSeverity = filterSeverity === "all" || incident.severity === filterSeverity;
    const matchesStatus = filterStatus === "all" || incident.status === filterStatus;
    const locationLabel = incident.location || "";
    const matchesSearch = searchQuery === "" || 
      incident.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      locationLabel.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSeverity && matchesStatus && matchesSearch;
  });

  useEffect(() => {
    if (selectedIncident && !filteredIncidents.some((incident) => incident.id === selectedIncident.id)) {
      setSelectedIncident(null);
    }
  }, [filteredIncidents, selectedIncident]);

  const stats = [
    {
      title: "Active Incidents",
      value: mockIncidents.filter(i => i.status === "active").length,
      change: 12,
      changeLabel: "vs last 24h",
      icon: <Activity className="w-6 h-6" />,
      iconColor: "text-rose-400",
      bgColor: "bg-rose-500/10",
      trend: "up" as const,
    },
    {
      title: "Crime Hotspots",
      value: mockHotspots.length,
      change: 3,
      changeLabel: "new this week",
      icon: <MapPin className="w-6 h-6" />,
      iconColor: "text-amber-400",
      bgColor: "bg-amber-500/10",
      trend: "up" as const,
    },
    {
      title: "Resolved Cases",
      value: mockIncidents.filter(i => i.status === "resolved").length,
      change: -5,
      changeLabel: "vs last week",
      icon: <Shield className="w-6 h-6" />,
      iconColor: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
      trend: "down" as const,
    },
    {
      title: "Response Time",
      value: "4.2 min",
      change: -15,
      changeLabel: "improvement",
      icon: <Clock className="w-6 h-6" />,
      iconColor: "text-sky-400",
      bgColor: "bg-sky-500/10",
      trend: "down" as const,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-100 flex items-center gap-3">
            <GlobeIcon className="w-7 h-7 text-cyan-400" />
            Karnataka EOC Command Dashboard
          </h1>
          <p className="text-slate-400 text-sm mt-1 font-mono">
            Real-time geospatial intelligence • {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1">
                  <RefreshCw className="w-4 h-4" />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Refresh data</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Select value={timeRange} onValueChange={setTimeRange} options={[
            { value: "1h", label: "Last Hour" },
            { value: "6h", label: "Last 6 Hours" },
            { value: "24h", label: "Last 24 Hours" },
            { value: "7d", label: "Last 7 Days" },
            { value: "30d", label: "Last 30 Days" },
          ]} className="w-[160px]">
            <SelectTrigger className="bg-slate-800/50 border-slate-700">
              <SelectValue placeholder="Time Range" options={[]} />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              <SelectItem value="1h">Last Hour</SelectItem>
              <SelectItem value="6h">Last 6 Hours</SelectItem>
              <SelectItem value="24h">Last 24 Hours</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} loading={isLoading} />
        ))}
      </div>

      {/* HERO COMMAND CENTER: 3D GLOBE EOC (FULL WIDTH HERO SECTION) */}
      <Card className="bg-slate-950 border-cyan-500/30 overflow-hidden shadow-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
              <Target className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <CardTitle className="font-mono text-base font-bold text-cyan-300 tracking-wider uppercase">
                3D KARNATAKA GEOSPATIAL COMMAND CENTER
              </CardTitle>
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
                Level of Detail (LOD) Interactive GIS Operations Deck
              </p>
            </div>
          </div>
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 font-mono">
            60 FPS GIS ACTIVE
          </Badge>
        </CardHeader>
        <CardContent className="p-0 h-[680px] relative">
          <Suspense fallback={<Skeleton className="h-[680px] w-full rounded-none" />}>
            <IncidentGlobe
              incidents={filteredIncidents}
              selectedIncident={selectedIncident}
              onIncidentSelect={handleIncidentSelect}
              className="w-full h-full"
            />
          </Suspense>
        </CardContent>
      </Card>

      {/* Secondary Content Grid: Live Feed & Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Incidents Feed */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-slate-900/50 border-slate-800 overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-500/10 rounded-lg border border-rose-500/20">
                  <Activity className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <CardTitle className="font-display text-lg">Live Incident Feed</CardTitle>
                  <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                    Real-time updates • Auto-refresh: 30s
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Search incidents..."
                  value={searchQuery}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                  className="w-[200px] bg-slate-800/50 border-slate-700"
                  icon={<Search className="w-4 h-4" />}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="gap-1">
                      <Filter className="w-4 h-4" />
                      <span className="hidden sm:inline">Filters</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-slate-900 border-slate-700 min-w-[200px]">
                    <div className="p-2 border-b border-slate-700">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block mb-2">Severity</label>
                      <Select value={filterSeverity} onValueChange={setFilterSeverity} options={[
                        { value: "all", label: "All" },
                        { value: "critical", label: "Critical" },
                        { value: "high", label: "High" },
                        { value: "medium", label: "Medium" },
                        { value: "low", label: "Low" },
                      ]}>
                        <SelectTrigger className="bg-slate-800 border-slate-700">
                          <SelectValue placeholder="All Severities" options={[]} />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-700">
                          <SelectItem value="all">All</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <DropdownMenuSeparator className="my-1 border-slate-700" />
                    <div className="p-2 border-b border-slate-700">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block mb-2">Status</label>
                      <Select value={filterStatus} onValueChange={setFilterStatus} options={[
                        { value: "all", label: "All" },
                        { value: "active", label: "Active" },
                        { value: "investigating", label: "Investigating" },
                        { value: "pending", label: "Pending" },
                        { value: "resolved", label: "Resolved" },
                      ]}>
                        <SelectTrigger className="bg-slate-800 border-slate-700">
                          <SelectValue placeholder="All Statuses" options={[]} />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-700">
                          <SelectItem value="all">All</SelectItem>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="investigating">Investigating</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="divide-y divide-slate-800">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="p-4">
                      <div className="flex items-center gap-3">
                        <Skeleton className="w-10 h-10 rounded-lg" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {filteredIncidents.map((incident, index) => {
                    const severity = severityConfig[incident.severity];
                    const status = statusConfig[incident.status];
                    const isSelected = selectedIncident?.id === incident.id;
                    return (
                      <button
                        key={incident.id}
                        type="button"
                        onClick={() => handleIncidentSelect(incident)}
                        className={`w-full text-left p-4 transition-colors flex items-center gap-4 animate-slide-up ${
                          isSelected ? "bg-slate-800/60 border-l-4 border-sky-500/40" : "hover:bg-slate-800/30"
                        } ${incident.severity === "critical" ? "bg-rose-500/5 border-l-4 border-rose-500" : ""}`}
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div className={`p-2 rounded-lg ${severity.color} border ${severity.color.replace("bg-", "border-").replace("/10", "/30")} flex-shrink-0`}>
                          {severity.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-sm font-medium text-slate-100">{incident.id}</span>
                            <Badge variant="outline" className={severity.color.replace("bg-", "bg-").replace("/10", "/20")}>
                              {severity.label}
                            </Badge>
                            <Badge variant="outline" className={`bg-${status.color.replace("bg-", "")}/20 border-${status.color.replace("bg-", "")}/30 text-${status.color.replace("bg-", "")}-400`}>
                              {status.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-sm text-slate-400 flex-wrap">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {incident.location}
                            </span>
                            <span className="flex items-center gap-1 font-mono text-[10px]">
                              <Clock className="w-3 h-3" />
                              {incident.time}
                            </span>
                            {incident.assignedTo && (
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {incident.assignedTo}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-slate-500 hover:text-slate-300">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="left" className="bg-slate-900 border-slate-700">
                                <p className="text-sm text-slate-300">Actions: View, Assign, Update</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </button>
                    );
                  })}
                  {filteredIncidents.length === 0 && (
                    <div className="p-8 text-center">
                      <Search className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                      <p className="text-slate-500">No incidents match your filters</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t border-slate-800">
              <span className="text-sm text-slate-500 font-mono">
                Showing {filteredIncidents.length} of {mockIncidents.length} incidents
              </span>
              <Button variant="ghost" size="sm" className="gap-1">
                View All Incidents
                <ArrowUpRight className="w-4 h-4" />
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Right Column - Quick Actions & Status */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card className="bg-slate-900/50 border-slate-800">
            <CardHeader className="pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-sky-500/10 rounded-lg border border-sky-500/20">
                  <Zap className="w-5 h-5 text-sky-400" />
                </div>
                <CardTitle className="font-display text-lg">Quick Actions</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 bg-slate-800/50 hover:bg-rose-500/10 hover:border-rose-500/30 border-slate-700">
                <div className="p-2 bg-rose-500/10 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-rose-400" />
                </div>
                <div className="text-left flex-1">
                  <p className="font-medium text-slate-100">Report New Incident</p>
                  <p className="text-xs text-slate-500">File a new crime report</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500" />
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 bg-slate-800/50 hover:bg-sky-500/10 hover:border-sky-500/30 border-slate-700">
                <div className="p-2 bg-sky-500/10 rounded-lg">
                  <Map className="w-5 h-5 text-sky-400" />
                </div>
                <div className="text-left flex-1">
                  <p className="font-medium text-slate-100">View Heatmap</p>
                  <p className="text-xs text-slate-500">Open interactive crime map</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500" />
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 bg-slate-800/50 hover:bg-amber-500/10 hover:border-amber-500/30 border-slate-700">
                <div className="p-2 bg-amber-500/10 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-left flex-1">
                  <p className="font-medium text-slate-100">Generate Prediction</p>
                  <p className="text-xs text-slate-500">Run AI crime forecast</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500" />
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 bg-slate-800/50 hover:bg-emerald-500/10 hover:border-emerald-500/30 border-slate-700">
                <div className="p-2 bg-emerald-500/10 rounded-lg">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-left flex-1">
                  <p className="font-medium text-slate-100">Export Report</p>
                  <p className="text-xs text-slate-500">Download daily briefing</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500" />
              </Button>
            </CardContent>
          </Card>

          {/* System Status */}
          <Card className="bg-slate-900/50 border-slate-800">
            <CardHeader className="pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                  <Shield className="w-5 h-5 text-emerald-400" />
                </div>
                <CardTitle className="font-display text-lg">System Status</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-sm font-medium text-slate-100">AI Prediction Engine</span>
                </div>
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                  Operational
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-sm font-medium text-slate-100">Data Ingestion Pipeline</span>
                </div>
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                  Operational
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-sm font-medium text-slate-100">Real-time Feed</span>
                </div>
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                  Live
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span className="text-sm font-medium text-slate-100">Satellite Imagery</span>
                </div>
                <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/30">
                  Updating
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
