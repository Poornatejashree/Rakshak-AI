import React, { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import cytoscape from "cytoscape";
import { GitBranch, HelpCircle } from "lucide-react";

interface NetworkNode {
  data: {
    id: string;
    label: string;
    role: string;
    status: "Active" | "Surveillance" | "Custody";
    val: number;
  };
}

interface NetworkEdge {
  data: {
    id: string;
    source: string;
    target: string;
    type: string;
    weight: number;
  };
}

interface NetworkData {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
}

export const CriminalNetwork: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);

  const { data: networkData, isLoading } = useQuery<NetworkData>({
    queryKey: ["criminalNetwork"],
    queryFn: () => api.get("/analytics/criminal-network").then((res) => res.data),
  });

  useEffect(() => {
    if (!containerRef.current || !networkData) return;

    // Destroy existing graph
    if (cyRef.current) {
      cyRef.current.destroy();
    }

    const cy = cytoscape({
      container: containerRef.current,
      elements: [
        ...networkData.nodes.map((node) => ({
          group: "nodes" as const,
          data: {
            id: node.data.id,
            label: node.data.label,
            role: node.data.role,
            status: node.data.status,
            val: node.data.val,
          },
        })),
        ...networkData.edges.map((edge) => ({
          group: "edges" as const,
          data: {
            id: edge.data.id,
            source: edge.data.source,
            target: edge.data.target,
            type: edge.data.type,
            weight: edge.data.weight,
          },
        })),
      ],
      style: [
        {
          selector: "node",
          style: {
            "background-color": (ele: any) => {
              const status = ele.data("status");
              if (status === "Active") return "#ef4444"; // Red for dangerous/active kingpin
              if (status === "Surveillance") return "#eab308"; // Amber
              return "#64748b"; // Steel gray for in-custody
            },
            width: (ele: any) => ele.data("val") + 12,
            height: (ele: any) => ele.data("val") + 12,
            label: "data(label)",
            "color": "#f8fafc",
            "font-size": "10px",
            "font-family": "monospace",
            "text-valign": "bottom",
            "text-margin-y": 4,
            "border-width": 2,
            "border-color": "#0f172a",
          },
        },
        {
          selector: "edge",
          style: {
            width: (ele: any) => ele.data("weight"),
            "line-color": "#475569",
            "target-arrow-color": "#475569",
            "target-arrow-shape": "triangle",
            "curve-style": "bezier",
            label: "data(type)",
            "font-size": "8px",
            "font-family": "monospace",
            "color": "#94a3b8",
            "text-background-opacity": 0.7,
            "text-background-color": "#0f172a",
            "text-background-padding": "2px",
            "text-background-shape": "roundrectangle",
          },
        },
      ],
      layout: {
        name: "cose",
        nodeOverlap: 20,
        animate: true,
        animationDuration: 500,
        fit: true,
      },
    });

    cyRef.current = cy;

    return () => {
      if (cyRef.current) {
        cyRef.current.destroy();
        cyRef.current = null;
      }
    };
  }, [networkData]);

  return (
    <div className="flex-1 flex flex-col space-y-6 min-h-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white">
            Syndicate Link Analysis
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            CRIMINAL TRANSACTION & RELATIONSHIP MAP
          </p>
        </div>

        <div className="flex items-center space-x-2 font-mono text-[10px] text-slate-500">
          <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
          <span>CYTOSCAPE RESOLVER ACTIVE</span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
        {/* Left Control Panel */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 lg:col-span-1 flex flex-col space-y-5">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-200 dark:border-slate-800">
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-white uppercase tracking-wider">
              Network Ledger
            </h3>
          </div>

          <div className="space-y-3.5 flex-1 overflow-y-auto pr-1">
            <div className="text-xs text-slate-500 leading-relaxed font-mono">
              Click elements in the network to inspect relationships, financial flows, and commands between suspects.
            </div>

            {/* Network Legend */}
            <div className="p-3 bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
              <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-mono mb-1">
                Node Status
              </div>
              <div className="flex items-center space-x-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                <span className="text-slate-700 dark:text-slate-300">Active Syndicate</span>
              </div>
              <div className="flex items-center space-x-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
                <span className="text-slate-700 dark:text-slate-300">Surveillance Target</span>
              </div>
              <div className="flex items-center space-x-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
                <span className="text-slate-700 dark:text-slate-300">In-Custody Suspect</span>
              </div>
            </div>

            {/* Node Listing */}
            {networkData && (
              <div className="space-y-2">
                <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-mono">
                  Identified Entities ({networkData.nodes.length})
                </div>
                <div className="space-y-1.5 max-h-[25vh] overflow-y-auto pr-1">
                  {networkData.nodes.map((node) => (
                    <div
                      key={node.data.id}
                      className="px-2.5 py-1.5 rounded bg-slate-100/30 dark:bg-slate-900/40 text-[11px] font-mono flex justify-between items-center"
                    >
                      <span className="text-slate-800 dark:text-slate-200 truncate pr-2">
                        {node.data.label.split(" (")[0]}
                      </span>
                      <span className="text-slate-400 text-[10px]">{node.data.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Graph Container */}
        <div className="lg:col-span-3 h-[60vh] lg:h-auto rounded-xl border border-slate-200 dark:border-slate-800 relative bg-[#070c14] overflow-hidden flex flex-col justify-end">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 z-20">
              <span className="text-xs text-slate-500 font-mono">Drawing network map...</span>
            </div>
          )}

          {/* Canvas Wrapper */}
          <div ref={containerRef} className="absolute inset-0 z-10" />

          {/* Quick HUD controls overlay */}
          <div className="absolute bottom-4 left-4 z-20 flex space-x-2 font-mono text-[9px] text-slate-400 bg-slate-950/80 px-2 py-1.5 rounded border border-slate-800/80">
            <span>ZOOM: PINCH</span>
            <span>|</span>
            <span>PAN: DRAG</span>
          </div>
        </div>
      </div>
    </div>
  );
};
