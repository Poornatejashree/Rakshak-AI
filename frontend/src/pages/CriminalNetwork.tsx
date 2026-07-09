import React, { useEffect, useRef, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";
import cytoscape from "cytoscape";
import { 
  GitBranch, 
  HelpCircle, 
  Search, 
  User, 
  ShieldAlert, 
  Car, 
  Phone, 
  CreditCard, 
  AlertOctagon, 
  Database,
  Maximize,
  Plus,
  Minus,
  Eye,
  XCircle,
  HelpCircle as QuestionIcon
} from "lucide-react";

interface NetworkNode {
  data: {
    id: string;
    label: string;
    type?: "Suspect" | "Victim" | "Vehicle" | "Phone" | "BankAccount" | "Incident";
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
    type: "Command" | "Association" | "Financial" | "Communication" | "Ownership" | "Involvement";
    weight: number;
  };
}

interface NetworkData {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
}

const allEntityTypes = ["Suspect", "Victim", "Vehicle", "Phone", "BankAccount", "Incident"] as const;
const allRelationshipTypes = ["Command", "Association", "Financial", "Communication", "Ownership", "Involvement"] as const;

export const CriminalNetwork: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const layoutRef = useRef<any>(null);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntityTypes, setSelectedEntityTypes] = useState<string[]>([...allEntityTypes]);
  const [selectedRelationshipTypes, setSelectedRelationshipTypes] = useState<string[]>([...allRelationshipTypes]);
  const [selectedNode, setSelectedNode] = useState<any>(null);

  // Cypher Console State
  const [activeTab, setActiveTab] = useState<"filters" | "cypher">("filters");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("custom");
  const [cypherQuery, setCypherQuery] = useState<string>("MATCH (n) OPTIONAL MATCH (n)-[r]->(m) RETURN n, r, m LIMIT 150");
  const [paramSource, setParamSource] = useState<string>("Suspect Name 1");
  const [paramTarget, setParamTarget] = useState<string>("Suspect Name 2");
  const [paramName, setParamName] = useState<string>("Suspect Name 1");
  const [paramFir, setParamFir] = useState<string>("FIR-2026-0001");
  const [paramHops, setParamHops] = useState<number>(2);
  const [isQuerying, setIsQuerying] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [consoleLog, setConsoleLog] = useState<string>("Console ready. Click Execute to query graph.");
  const [consoleError, setConsoleError] = useState<boolean>(false);

  const { data: networkData, isLoading } = useQuery<NetworkData>({
    queryKey: ["criminalNetwork"],
    queryFn: () => api.get("/analytics/criminal-network").then((res) => res.data),
  });

  const [displayData, setDisplayData] = useState<NetworkData | null>(null);

  useEffect(() => {
    if (networkData) {
      setDisplayData(networkData);
    }
  }, [networkData]);

  // Cypher Query Generator Effect
  useEffect(() => {
    if (selectedTemplate === "shortest_path") {
      setCypherQuery(
        `// Shortest Path between two persons\nMATCH (src:Person {name: "${paramSource}"})\nMATCH (tgt:Person {name: "${paramTarget}"})\nMATCH p = shortestPath((src)-[*1..6]-(tgt))\nRETURN p`
      );
    } else if (selectedTemplate === "co_accused") {
      setCypherQuery(
        `// Co-accused & victims linked to suspect cases\nMATCH (s:Person {name: "${paramName}"})-[:INVOLVED_IN]->(c:Crime)\nOPTIONAL MATCH (co:Person)-[r:INVOLVED_IN]->(c)\nOPTIONAL MATCH (v:Victim)-[vr:VICTIM_OF]->(c)\nRETURN s, c, co, r, v, vr`
      );
    } else if (selectedTemplate === "financial_flows") {
      setCypherQuery(
        `// Money laundering tracing for incident\nMATCH (c:Crime {fir_number: "${paramFir}"})<-[r:TRANSACTED_IN]-(ba:BankAccount)\nOPTIONAL MATCH (s:Person:Suspect)-[sf:FINANCIAL]->(ba)\nRETURN c, r, ba, s, sf`
      );
    } else if (selectedTemplate === "entity_network") {
      setCypherQuery(
        `// Entity multi-hop network tracing\nMATCH (n:Person {name: "${paramName}"})\nMATCH p = (n)-[*1..${paramHops}]-(m)\nRETURN p`
      );
    }
  }, [selectedTemplate, paramSource, paramTarget, paramName, paramFir, paramHops]);

  // Cypher execution handlers
  const handleExecuteQuery = async () => {
    setIsQuerying(true);
    setConsoleError(false);
    setConsoleLog("Executing Cypher query...");
    try {
      const res = await api.post("/graph/query", { query: cypherQuery });
      const fetchedData = res.data;
      if (fetchedData.nodes && fetchedData.nodes.length > 0) {
        setDisplayData(fetchedData);
        setConsoleLog(`Success: Returned ${fetchedData.nodes.length} nodes and ${fetchedData.edges.length} relationships.`);
      } else {
        setConsoleLog("Query executed successfully but returned 0 nodes or paths.");
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || err.message || "Unknown error";
      setConsoleLog(`Error: ${errMsg}`);
      setConsoleError(true);
    } finally {
      setIsQuerying(false);
    }
  };

  const handleSyncDatabase = async () => {
    setIsSyncing(true);
    setConsoleError(false);
    setConsoleLog("Syncing database tables to Neo4j graph database...");
    try {
      const res = await api.post("/graph/sync");
      setConsoleLog(`Sync Complete: ${res.data.message}`);
      // Refresh visualization with latest graph
      const refreshRes = await api.get("/analytics/criminal-network");
      setDisplayData(refreshRes.data);
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || err.message || "Sync failed";
      setConsoleLog(`Sync Error: ${errMsg}`);
      setConsoleError(true);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetGraph = () => {
    if (networkData) {
      setDisplayData(networkData);
      setCypherQuery("MATCH (n) OPTIONAL MATCH (n)-[r]->(m) RETURN n, r, m LIMIT 150");
      setSelectedTemplate("custom");
      setConsoleLog("Reset visualization to default graph.");
      setConsoleError(false);
    }
  };

  // Fallback to resolve type based on ID prefix if backend returns legacy data
  const resolveNodeType = (nodeData: any): string => {
    if (nodeData.type) return nodeData.type;
    const id = nodeData.id || "";
    if (id.startsWith("v")) return "Victim";
    if (id.startsWith("veh")) return "Vehicle";
    if (id.startsWith("p")) return "Phone";
    if (id.startsWith("bank")) return "BankAccount";
    if (id.startsWith("inc")) return "Incident";
    return "Suspect";
  };

  // Entity Icon Helper
  const getEntityIcon = (type: string) => {
    switch (type) {
      case "Suspect":
        return <User className="w-4 h-4 text-rose-500" />;
      case "Victim":
        return <ShieldAlert className="w-4 h-4 text-emerald-500" />;
      case "Vehicle":
        return <Car className="w-4 h-4 text-amber-500" />;
      case "Phone":
        return <Phone className="w-4 h-4 text-cyan-500" />;
      case "BankAccount":
        return <CreditCard className="w-4 h-4 text-violet-500" />;
      case "Incident":
        return <AlertOctagon className="w-4 h-4 text-orange-500" />;
      default:
        return <Database className="w-4 h-4 text-slate-500" />;
    }
  };

  // Helper for nodes matching the query in listing
  const visibleNodesList = useMemo(() => {
    if (!displayData) return [];
    return displayData.nodes.filter(node => {
      const type = resolveNodeType(node.data);
      const labelMatch = node.data.label.toLowerCase().includes(searchQuery.toLowerCase());
      const roleMatch = node.data.role.toLowerCase().includes(searchQuery.toLowerCase());
      const typeMatch = selectedEntityTypes.includes(type);
      return typeMatch && (labelMatch || roleMatch);
    });
  }, [displayData, searchQuery, selectedEntityTypes]);

  // Initial cytoscape construction
  useEffect(() => {
    if (!containerRef.current || !displayData) return;

    let destroyed = false;

    // Halt previous layout and core instance
    if (layoutRef.current) {
      try {
        layoutRef.current.stop();
      } catch (e) {
        // ignore
      }
      layoutRef.current = null;
    }

    if (cyRef.current) {
      try {
        cyRef.current.destroy();
      } catch (e) {
        // ignore
      }
      cyRef.current = null;
    }

    // Initialize Cytoscape core with pre-calculated widths, heights, and classes
    const cy = cytoscape({
      container: containerRef.current,
      elements: [
        ...displayData.nodes.map((node) => {
          const nodeType = resolveNodeType(node.data);
          const val = node.data.val || 20;
          let nodeWidth = val + 10;
          let nodeHeight = val + 10;
          
          if (nodeType === "Vehicle") {
            nodeWidth = val + 14;
            nodeHeight = val + 6;
          } else if (nodeType === "BankAccount") {
            nodeWidth = val + 12;
            nodeHeight = val + 4;
          }

          return {
            group: "nodes" as const,
            data: { 
              ...node.data,
              type: nodeType,
              width: nodeWidth,
              height: nodeHeight
            },
            classes: nodeType
          };
        }),
        ...displayData.edges.map((edge) => ({
          group: "edges" as const,
          data: { ...edge.data },
          classes: edge.data.type
        })),
      ],
      style: [
        // Base node styling
        {
          selector: "node",
          style: {
            width: "data(width)",
            height: "data(height)",
            label: "data(label)",
            "color": "#f8fafc",
            "font-size": "10px",
            "font-family": "monospace",
            "text-valign": "bottom",
            "text-margin-y": 6,
            "border-width": 2,
            "border-color": "#0f172a",
            "text-background-opacity": 0.8,
            "text-background-color": "#020617",
            "text-background-padding": "2px",
            "text-background-shape": "roundrectangle",
            "transition-property": "opacity, border-color, border-width, background-color",
            "transition-duration": 0.25,
          },
        },
        // Entity type shapes & colors using clean class selectors
        {
          selector: "node.Suspect",
          style: {
            "background-color": "#f43f5e", // Rose-500
            shape: "ellipse",
          }
        },
        {
          selector: "node.Victim",
          style: {
            "background-color": "#10b981", // Emerald-500
            shape: "hexagon",
          }
        },
        {
          selector: "node.Vehicle",
          style: {
            "background-color": "#eab308", // Amber-500
            shape: "rectangle",
          }
        },
        {
          selector: "node.Phone",
          style: {
            "background-color": "#06b6d4", // Cyan-500
            shape: "diamond",
          }
        },
        {
          selector: "node.BankAccount",
          style: {
            "background-color": "#8b5cf6", // Violet-500
            shape: "ellipse",
          }
        },
        {
          selector: "node.Incident",
          style: {
            "background-color": "#f97316", // Orange-500
            shape: "octagon",
          }
        },

        // Base edge styling
        {
          selector: "edge",
          style: {
            label: "data(type)",
            "font-size": "8px",
            "font-family": "monospace",
            "color": "#94a3b8",
            "text-background-opacity": 0.8,
            "text-background-color": "#020617",
            "text-background-padding": "2px",
            "text-background-shape": "roundrectangle",
            "curve-style": "bezier",
            "transition-property": "opacity, line-color, target-arrow-color",
            "transition-duration": 0.25,
          },
        },
        // Edge types styling using clean class selectors
        {
          selector: "edge.Command",
          style: {
            "line-color": "#f43f5e",
            "target-arrow-color": "#f43f5e",
            "target-arrow-shape": "triangle",
            width: 3.5,
          }
        },
        {
          selector: "edge.Association",
          style: {
            "line-style": "dashed",
            "line-color": "#64748b",
            "target-arrow-shape": "none",
            width: 2,
          }
        },
        {
          selector: "edge.Financial",
          style: {
            "line-color": "#10b981",
            "target-arrow-color": "#10b981",
            "target-arrow-shape": "triangle",
            width: 2.5,
          }
        },
        {
          selector: "edge.Communication",
          style: {
            "line-style": "dashed",
            "line-color": "#06b6d4",
            "target-arrow-shape": "none",
            width: 2,
          }
        },
        {
          selector: "edge.Ownership",
          style: {
            "line-color": "#eab308",
            "target-arrow-shape": "none",
            width: 2,
          }
        },
        {
          selector: "edge.Involvement",
          style: {
            "line-color": "#f97316",
            "target-arrow-color": "#f97316",
            "target-arrow-shape": "triangle",
            width: 2,
          }
        },

        // Highlighting / Dimming States
        {
          selector: ".dimmed",
          style: {
            opacity: 0.15,
            "text-opacity": 0.15,
          },
        },
        {
          selector: ".highlighted",
          style: {
            opacity: 1.0,
            "text-opacity": 1.0,
            "border-color": "#22d3ee", // Cyan border highlight
            "border-width": 3,
          },
        },
        {
          selector: "edge.highlighted",
          style: {
            "line-color": "#22d3ee",
            "target-arrow-color": "#22d3ee",
            width: 4,
          }
        },
        {
          selector: ".filtered-out",
          style: {
            visibility: "hidden", // Use visibility hidden instead of display none to prevent cose layout crashes
          },
        },
      ],
      layout: { name: "preset" } // Preset does nothing initially
    });

    // Set up interactive node tap event
    cy.on("tap", "node", (evt) => {
      const node = evt.target;
      setSelectedNode(node.data());

      // Perform neighborhood highlight dims
      cy.batch(() => {
        cy.elements().addClass("dimmed").removeClass("highlighted");
        node.removeClass("dimmed").addClass("highlighted");
        node.neighborhood().removeClass("dimmed").addClass("highlighted");
      });
    });

    // Clear highlight on canvas tap
    cy.on("tap", (evt) => {
      if (evt.target === cy) {
        setSelectedNode(null);
        cy.batch(() => {
          cy.elements().removeClass("dimmed").removeClass("highlighted");
        });
      }
    });

    cyRef.current = cy;

    // Use ResizeObserver to ensure canvas layout runs only when width/height are physical
    let layoutStarted = false;
    const resizeObserver = new ResizeObserver(() => {
      if (destroyed || !cyRef.current) return;
      
      const width = containerRef.current?.clientWidth || 0;
      const height = containerRef.current?.clientHeight || 0;

      if (width > 0 && height > 0) {
        try {
          cyRef.current.resize();
          
          if (!layoutStarted) {
            // Run the force layout only inside the container's actual non-zero dimensions
            const layout = cyRef.current.layout({
              name: "cose",
              nodeOverlap: 25,
              animate: false, // Run synchronously
              fit: true,
            });
            layout.run();
            layoutRef.current = layout;
            layoutStarted = true;
          }
        } catch (e) {
          console.error("Cytoscape layout execution error:", e);
        }
      }
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      destroyed = true;
      resizeObserver.disconnect();
      
      if (layoutRef.current) {
        try {
          layoutRef.current.stop();
        } catch (e) {
          // ignore
        }
        layoutRef.current = null;
      }

      if (cyRef.current) {
        try {
          cyRef.current.stop();
          cyRef.current.destroy();
        } catch (e) {
          // ignore destroy errors
        }
        cyRef.current = null;
      }
    };
  }, [displayData]);

  // Apply filters dynamically using classes instead of destroying layouts
  useEffect(() => {
    if (!cyRef.current) return;
    const cy = cyRef.current;

    let destroyed = false;

    // Defer execution slightly to make sure layout calculations finished
    const timeout = setTimeout(() => {
      if (destroyed || !cyRef.current) return;
      try {
        cy.batch(() => {
          // Clear previous filters
          cy.elements().removeClass("filtered-out");

          // Hide nodes of deselected types
          const nodesToHide = cy.nodes().filter((node) => {
            const type = node.data("type") || "Suspect";
            const matchesSearch = searchQuery === "" || node.data("label").toLowerCase().includes(searchQuery.toLowerCase()) || node.data("role").toLowerCase().includes(searchQuery.toLowerCase());
            return !selectedEntityTypes.includes(type) || !matchesSearch;
          });
          nodesToHide.addClass("filtered-out");

          // Hide edges of deselected types or those connected to hidden nodes
          const edgesToHide = cy.edges().filter((edge) => {
            const type = edge.data("type");
            const sourceHidden = edge.source().hasClass("filtered-out");
            const targetHidden = edge.target().hasClass("filtered-out");
            return !selectedRelationshipTypes.includes(type) || sourceHidden || targetHidden;
          });
          edgesToHide.addClass("filtered-out");
        });
      } catch (e) {
        // ignore filter modification errors on cleanup
      }
    }, 50);

    return () => {
      destroyed = true;
      clearTimeout(timeout);
    };
  }, [selectedEntityTypes, selectedRelationshipTypes, searchQuery]);

  // Focus and Zoom on a specific Node
  const focusNode = (nodeId: string) => {
    if (!cyRef.current) return;
    const node = cyRef.current.getElementById(nodeId);
    if (node && node.length > 0) {
      cyRef.current.animate({
        center: { eles: node },
        zoom: 2.2,
      }, {
        duration: 800
      });
      setSelectedNode(node.data());
      cyRef.current.batch(() => {
        cyRef.current!.elements().addClass("dimmed").removeClass("highlighted");
        node.removeClass("dimmed").addClass("highlighted");
        node.neighborhood().removeClass("dimmed").addClass("highlighted");
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-5 min-h-0">
      {/* Page Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-cyan-400 animate-pulse" />
            Criminal Link Network
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
            CYTOSCAPE CROSS-CORRELATION GRAPH SYSTEM // STABLE RESOLVER ACTIVE
          </p>
        </div>

        <div className="flex items-center space-x-3 font-mono text-[10px] text-slate-500 bg-slate-100 dark:bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
          <Database className="w-3.5 h-3.5 text-cyan-400" />
          <span>GRAPH CORRELATIONS SEEDED // ENCRYPTED LINK MAP</span>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5 flex-1 min-h-0">
        {/* Left Side Control Panel */}
        <div className="glass-card rounded-xl p-5 border border-slate-200 dark:border-slate-800 xl:col-span-1 flex flex-col space-y-4 h-[80vh] xl:h-auto overflow-hidden">
          <div className="flex border-b border-slate-200 dark:border-slate-800 flex-shrink-0">
            <button
              onClick={() => setActiveTab("filters")}
              className={`flex-1 pb-2 text-center text-xs font-mono font-bold uppercase tracking-wider transition ${
                activeTab === "filters"
                  ? "text-cyan-400 border-b-2 border-cyan-400"
                  : "text-slate-500 hover:text-slate-400"
              }`}
            >
              Control Filters
            </button>
            <button
              onClick={() => setActiveTab("cypher")}
              className={`flex-1 pb-2 text-center text-xs font-mono font-bold uppercase tracking-wider transition ${
                activeTab === "cypher"
                  ? "text-cyan-400 border-b-2 border-cyan-400"
                  : "text-slate-500 hover:text-slate-400"
              }`}
            >
              Cypher Console
            </button>
          </div>

          {activeTab === "filters" ? (
            /* Controls scroll area */
            <div className="flex-1 overflow-y-auto pr-1 space-y-5">
              {/* Search Input Box */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase font-mono flex items-center gap-1">
                  <Search className="w-3 h-3" /> Entity Search
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder="Filter suspect, role, phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-955 border border-slate-255 dark:border-slate-850/85 rounded-lg pl-9 pr-4 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Entity Filter Checkboxes */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase border-b border-slate-200 dark:border-slate-850/80 pb-1">
                  <span>Entity Types</span>
                  <button
                    onClick={() => setSelectedEntityTypes(selectedEntityTypes.length === allEntityTypes.length ? [] : [...allEntityTypes])}
                    className="text-[9.5px] lowercase underline text-cyan-400 hover:text-cyan-300 bg-transparent border-none cursor-pointer"
                  >
                    {selectedEntityTypes.length === allEntityTypes.length ? "deselect all" : "select all"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {allEntityTypes.map((type) => (
                    <label key={type} className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none font-mono">
                      <input
                        type="checkbox"
                        checked={selectedEntityTypes.includes(type)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedEntityTypes([...selectedEntityTypes, type]);
                          } else {
                            setSelectedEntityTypes(selectedEntityTypes.filter((t) => t !== type));
                          }
                        }}
                        className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-800 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-transparent"
                      />
                      <span className="flex items-center gap-1.5">
                        {getEntityIcon(type)}
                        {type}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Edge Filter Checkboxes */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase border-b border-slate-200 dark:border-slate-855 pb-1">
                  <span>Relationship Layers</span>
                  <button
                    onClick={() => setSelectedRelationshipTypes(selectedRelationshipTypes.length === allRelationshipTypes.length ? [] : [...allRelationshipTypes])}
                    className="text-[9.5px] lowercase underline text-cyan-400 hover:text-cyan-300 bg-transparent border-none cursor-pointer"
                  >
                    {selectedRelationshipTypes.length === allRelationshipTypes.length ? "deselect all" : "select all"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {allRelationshipTypes.map((relation) => (
                    <label key={relation} className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none font-mono">
                      <input
                        type="checkbox"
                        checked={selectedRelationshipTypes.includes(relation)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedRelationshipTypes([...selectedRelationshipTypes, relation]);
                          } else {
                            setSelectedRelationshipTypes(selectedRelationshipTypes.filter((r) => r !== relation));
                          }
                        }}
                        className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-800 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-transparent"
                      />
                      <span>{relation}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Search Node Ledger / identified listing */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase border-b border-slate-200 dark:border-slate-850/80 pb-1">
                  Target Registry ({visibleNodesList.length})
                </h4>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                  {visibleNodesList.length === 0 ? (
                    <div className="p-3 text-center font-mono text-[10px] text-slate-500 bg-slate-100/40 dark:bg-slate-955/20 border border-slate-200 dark:border-slate-850 rounded-lg">
                      NO REGISTRY ENTRIES MATCHED
                    </div>
                  ) : (
                    visibleNodesList.map((node) => {
                      const type = resolveNodeType(node.data);
                      return (
                        <div
                          key={node.data.id}
                          onClick={() => focusNode(node.data.id)}
                          className={`p-2 bg-slate-100/35 dark:bg-slate-955/20 border border-slate-200 dark:border-slate-800/80 rounded-lg hover:border-cyan-500/40 cursor-pointer transition select-none flex items-center justify-between font-mono text-[11px] ${
                            selectedNode && selectedNode.id === node.data.id ? "border-cyan-400 bg-cyan-955/5 dark:bg-cyan-955/10 shadow-[0_0_10px_rgba(6,182,212,0.1)]" : ""
                          }`}
                        >
                          <div className="flex items-center space-x-2 truncate pr-2">
                            {getEntityIcon(type)}
                            <span className="text-slate-755 dark:text-slate-250 font-semibold truncate font-mono">
                              {node.data.label.split(" (")[0]}
                            </span>
                          </div>
                          <span className="text-[9.5px] text-slate-400 flex-shrink-0 uppercase bg-slate-200 dark:bg-slate-900 px-1.5 py-0.5 rounded font-mono">
                            {type}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Cypher Console scroll area */
            <div className="flex-1 overflow-y-auto pr-1 space-y-4 font-mono text-xs flex flex-col justify-between h-full">
              <div className="space-y-3 flex-1 overflow-y-auto pr-0.5">
                {/* Predefined template selector */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Query Templates</label>
                  <select
                    value={selectedTemplate}
                    onChange={(e) => setSelectedTemplate(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-905 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-xs focus:outline-none text-slate-805 dark:text-white font-mono"
                  >
                    <option value="custom">-- Custom Cypher Editor --</option>
                    <option value="shortest_path">Shortest Path between Suspects</option>
                    <option value="co_accused">Co-accused Case Network</option>
                    <option value="financial_flows">Incident Financial Flows</option>
                    <option value="entity_network">Entity Multi-hop Network</option>
                  </select>
                </div>

                {/* Conditional Parameter Inputs */}
                {selectedTemplate === "shortest_path" && (
                  <div className="space-y-2 p-2.5 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-205 dark:border-slate-800/80 rounded-lg">
                    <div className="space-y-1">
                      <label className="text-[9px] text-slate-400 uppercase">Source Name</label>
                      <input
                        type="text"
                        value={paramSource}
                        onChange={(e) => setParamSource(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded p-1.5 text-xs text-slate-800 dark:text-white"
                      />
                    </div>
                    <div className="space-y-1 mt-2">
                      <label className="text-[9px] text-slate-400 uppercase">Target Name</label>
                      <input
                        type="text"
                        value={paramTarget}
                        onChange={(e) => setParamTarget(e.target.value)}
                        className="w-full bg-white dark:bg-slate-955 border border-slate-200 dark:border-slate-850 rounded p-1.5 text-xs text-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                {selectedTemplate === "co_accused" && (
                  <div className="space-y-2 p-2.5 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded-lg">
                    <div className="space-y-1">
                      <label className="text-[9px] text-slate-400 uppercase">Suspect Name</label>
                      <input
                        type="text"
                        value={paramName}
                        onChange={(e) => setParamName(e.target.value)}
                        className="w-full bg-white dark:bg-slate-955 border border-slate-200 dark:border-slate-850 rounded p-1.5 text-xs text-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                {selectedTemplate === "financial_flows" && (
                  <div className="space-y-2 p-2.5 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded-lg">
                    <div className="space-y-1">
                      <label className="text-[9px] text-slate-400 uppercase">Incident Case (FIR Number)</label>
                      <input
                        type="text"
                        value={paramFir}
                        onChange={(e) => setParamFir(e.target.value)}
                        className="w-full bg-white dark:bg-slate-955 border border-slate-200 dark:border-slate-850 rounded p-1.5 text-xs text-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                {selectedTemplate === "entity_network" && (
                  <div className="space-y-2 p-2.5 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded-lg">
                    <div className="space-y-1">
                      <label className="text-[9px] text-slate-400 uppercase">Entity Name</label>
                      <input
                        type="text"
                        value={paramName}
                        onChange={(e) => setParamName(e.target.value)}
                        className="w-full bg-white dark:bg-slate-955 border border-slate-200 dark:border-slate-850 rounded p-1.5 text-xs text-slate-800 dark:text-white"
                      />
                    </div>
                    <div className="space-y-1 mt-2">
                      <label className="text-[9px] text-slate-400 uppercase">Max Hops (1-3)</label>
                      <select
                        value={paramHops}
                        onChange={(e) => setParamHops(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-955 border border-slate-200 dark:border-slate-850 rounded p-1.5 text-xs text-slate-800 dark:text-white font-mono"
                      >
                        <option value={1}>1 Hop</option>
                        <option value={2}>2 Hops</option>
                        <option value={3}>3 Hops</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Cypher Code Textarea */}
                <div className="space-y-1 flex flex-col">
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Cypher Statement</label>
                  <textarea
                    value={cypherQuery}
                    onChange={(e) => {
                      setCypherQuery(e.target.value);
                      if (selectedTemplate !== "custom") setSelectedTemplate("custom");
                    }}
                    disabled={isQuerying}
                    rows={7}
                    className="w-full p-2 bg-[#020617] border border-slate-800 rounded-lg text-emerald-400 font-mono text-[10.5px] leading-relaxed resize-none focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
                  />
                </div>

                {/* Console Log Feedback Box */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Console Execution Output</label>
                  <div className={`p-2 rounded-lg border font-mono text-[9px] h-20 overflow-y-auto leading-relaxed scrollbar-thin ${
                    consoleError 
                      ? "bg-rose-955/20 border-rose-900/40 text-rose-450" 
                      : "bg-[#020617]/80 border-slate-850 text-cyan-400"
                  }`}>
                    {consoleLog}
                  </div>
                </div>
              </div>

              {/* Action Buttons Grid */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex-shrink-0">
                <button
                  onClick={handleExecuteQuery}
                  disabled={isQuerying || isSyncing}
                  className="col-span-2 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold uppercase tracking-wider text-[10px] transition text-center flex items-center justify-center space-x-1 disabled:opacity-50"
                >
                  {isQuerying ? "Querying..." : "Execute Cypher Query"}
                </button>
                <button
                  onClick={handleSyncDatabase}
                  disabled={isSyncing || isQuerying}
                  className="py-1.5 rounded-lg border border-slate-350 dark:border-slate-800 hover:border-cyan-500/50 text-[9px] font-bold text-slate-700 dark:text-slate-300 uppercase transition flex items-center justify-center space-x-1 disabled:opacity-50"
                  title="Force ingest relational databases to Neo4j graph"
                >
                  {isSyncing ? "Syncing..." : "Sync Neo4j"}
                </button>
                <button
                  onClick={handleResetGraph}
                  disabled={isSyncing || isQuerying}
                  className="py-1.5 rounded-lg border border-slate-350 dark:border-slate-800 hover:border-rose-500/50 text-[9px] font-bold text-slate-700 dark:text-slate-300 uppercase transition flex items-center justify-center space-x-1"
                  title="Clear custom filters and show entire database graph"
                >
                  Reset View
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Syndicate Graph Visual Canvas */}
        <div className="xl:col-span-3 min-h-[60vh] xl:min-h-[70vh] rounded-xl border border-slate-200 dark:border-slate-850 relative bg-[#070c14] overflow-hidden flex flex-col justify-between shadow-inner">
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-955/85 z-20 space-y-2">
              <GitBranch className="w-8 h-8 text-cyan-400 animate-spin" />
              <span className="text-xs text-slate-500 font-mono tracking-widest uppercase">Drawing Syndicate Relations...</span>
            </div>
          )}

          {/* Graph Element Canvas - Placed in normal layout flow to resolve physical height */}
          <div ref={containerRef} className="relative w-full h-full flex-1 min-h-[500px] z-10" />

          {/* Map Overlay Manual Controls HUD */}
          <div className="absolute top-4 right-4 z-20 flex space-x-1.5">
            <button
              onClick={() => cyRef.current?.fit()}
              title="Fit Graph Visual"
              className="p-1.5 bg-slate-955/90 border border-cyan-500/20 text-slate-400 hover:text-cyan-400 rounded-md transition shadow-md focus:outline-none hover:border-cyan-400/40"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => cyRef.current?.zoom(cyRef.current.zoom() + 0.25)}
              title="Zoom In"
              className="p-1.5 bg-slate-955/90 border border-cyan-500/20 text-slate-400 hover:text-cyan-400 rounded-md transition shadow-md focus:outline-none hover:border-cyan-400/40"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => cyRef.current?.zoom(cyRef.current.zoom() - 0.25)}
              title="Zoom Out"
              className="p-1.5 bg-slate-955/90 border border-cyan-500/20 text-slate-400 hover:text-cyan-400 rounded-md transition shadow-md focus:outline-none hover:border-cyan-400/40"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Target Inspector Node Ledger Panel (Bottom Overlay) */}
          {selectedNode ? (
            <div className="absolute bottom-4 right-4 left-4 xl:left-auto xl:w-96 z-20 bg-slate-955/95 border border-cyan-400/30 text-white p-4 rounded-xl shadow-2xl backdrop-blur-md flex flex-col space-y-2.5 animate-fadeIn font-mono">
              <div className="flex justify-between items-start border-b border-slate-800 pb-2 mb-1">
                <div className="flex items-center space-x-2">
                  {getEntityIcon(selectedNode.type)}
                  <div>
                    <h4 className="font-semibold text-xs text-white uppercase tracking-wider">{selectedNode.label}</h4>
                    <span className="text-[9px] text-slate-500 font-mono block">ENTITY ID: {selectedNode.id}</span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedNode(null);
                    cyRef.current?.batch(() => {
                      cyRef.current?.elements().removeClass("dimmed").removeClass("highlighted");
                    });
                  }}
                  className="text-slate-500 hover:text-rose-400 focus:outline-none"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10.5px]">
                <div>
                  <span className="text-slate-550 block uppercase text-[8px] tracking-widest">Clearance Type</span>
                  <span className="font-semibold text-slate-200">{selectedNode.type}</span>
                </div>
                <div>
                  <span className="text-slate-555 block uppercase text-[8px] tracking-widest">Identified Role</span>
                  <span className="font-semibold text-slate-200">{selectedNode.role}</span>
                </div>
                {selectedNode.status && (
                  <div className="col-span-2 mt-1">
                    <span className="text-slate-550 block uppercase text-[8px] tracking-widest">Surveillance Clearance</span>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[9px] uppercase font-bold ${
                      selectedNode.status === "Active" 
                        ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        : selectedNode.status === "Surveillance"
                        ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        : "bg-slate-800 text-slate-400 border border-slate-700/30"
                    }`}>
                      STATUS: {selectedNode.status}
                    </span>
                  </div>
                )}
              </div>

              <button
                onClick={() => focusNode(selectedNode.id)}
                className="mt-2.5 flex items-center justify-center space-x-1.5 w-full bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/40 text-cyan-400 hover:text-cyan-300 font-mono text-[10.5px] uppercase py-2 rounded-lg transition"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Center Viewport Coordinates</span>
              </button>
            </div>
          ) : (
            <div className="absolute bottom-4 left-4 z-20 flex items-center space-x-2 font-mono text-[9px] text-slate-500 bg-slate-955/80 px-2.5 py-1.5 rounded border border-slate-850/60 select-none">
              <QuestionIcon className="w-3 h-3 text-slate-600" />
              <span>TAP ANY ELEMENT FOR INTEL DOSSIER INTERPRETATION // ZOOM: PINCH // PAN: DRAG</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
