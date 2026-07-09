import logging
from typing import Dict, Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from neo4j.graph import Node, Relationship, Path

from app.database import get_db
from app.database_neo4j import neo4j_db
from app.sync_neo4j import sync_sql_to_neo4j
from app.core.dependencies import get_current_user
from app.models.user import User

logger = logging.getLogger("app.routers.graph")
router = APIRouter()

# Request schemas
class CypherQueryRequest(BaseModel):
    query: str
    params: Optional[Dict[str, Any]] = None

class CypherGenerateRequest(BaseModel):
    template: str  # e.g., 'shortest_path', 'co_accused', 'financial_flows', 'entity_network'
    params: Dict[str, Any]


def format_neo4j_to_cytoscape(records) -> dict:
    """
    Parses Neo4j records and extracts Nodes, Relationships, and Paths,
    formatting them into a Cytoscape-compatible structure:
    {
      "nodes": [ { "data": { "id": "...", "label": "...", ... } } ],
      "edges": [ { "data": { "id": "...", "source": "...", ... } } ]
    }
    """
    nodes = {}
    edges = {}
    
    for record in records:
        for key in record.keys():
            value = record[key]
            if not value:
                continue
            
            # If it's a list (like paths or collections)
            values = value if isinstance(value, list) else [value]
            
            for item in values:
                if isinstance(item, Node):
                    node_id = item.get("id") or str(item.element_id)
                    labels = list(item.labels)
                    
                    # Deduce visual node type from labels
                    node_type = "Suspect"
                    if "Officer" in labels:
                        node_type = "Officer"
                    elif "Victim" in labels:
                        node_type = "Victim"
                    elif "Vehicle" in labels:
                        node_type = "Vehicle"
                    elif "Phone" in labels:
                        node_type = "Phone"
                    elif "BankAccount" in labels:
                        node_type = "BankAccount"
                    elif "Incident" in labels or "Crime" in labels:
                        node_type = "Incident"
                    
                    nodes[node_id] = {
                        "data": {
                            "id": node_id,
                            "label": item.get("label") or item.get("name") or item.get("fir_number") or node_id,
                            "type": item.get("type") or node_type,
                            "role": item.get("role") or item.get("wanted_status") or item.get("vehicle_type") or item.get("bank_name") or "",
                            "status": item.get("status") or "Active",
                            "val": item.get("val") or 20
                        }
                    }
                    
                elif isinstance(item, Relationship):
                    edge_id = str(item.element_id)
                    source_id = item.start_node.get("id") or str(item.start_node.element_id)
                    target_id = item.end_node.get("id") or str(item.end_node.element_id)
                    
                    edges[edge_id] = {
                        "data": {
                            "id": edge_id,
                            "source": source_id,
                            "target": target_id,
                            "type": item.type,
                            "weight": item.get("weight") or 2
                        }
                    }
                    
                elif isinstance(item, Path):
                    for path_node in item.nodes:
                        node_id = path_node.get("id") or str(path_node.element_id)
                        labels = list(path_node.labels)
                        
                        node_type = "Suspect"
                        if "Officer" in labels:
                            node_type = "Officer"
                        elif "Victim" in labels:
                            node_type = "Victim"
                        elif "Vehicle" in labels:
                            node_type = "Vehicle"
                        elif "Phone" in labels:
                            node_type = "Phone"
                        elif "BankAccount" in labels:
                            node_type = "BankAccount"
                        elif "Incident" in labels or "Crime" in labels:
                            node_type = "Incident"
                            
                        nodes[node_id] = {
                            "data": {
                                "id": node_id,
                                "label": path_node.get("label") or path_node.get("name") or path_node.get("fir_number") or node_id,
                                "type": path_node.get("type") or node_type,
                                "role": path_node.get("role") or path_node.get("wanted_status") or path_node.get("vehicle_type") or path_node.get("bank_name") or "",
                                "status": path_node.get("status") or "Active",
                                "val": path_node.get("val") or 20
                            }
                        }
                        
                    for path_rel in item.relationships:
                        edge_id = str(path_rel.element_id)
                        src_id = path_rel.start_node.get("id") or str(path_rel.start_node.element_id)
                        tgt_id = path_rel.end_node.get("id") or str(path_rel.end_node.element_id)
                        
                        edges[edge_id] = {
                            "data": {
                                "id": edge_id,
                                "source": src_id,
                                "target": tgt_id,
                                "type": path_rel.type,
                                "weight": path_rel.get("weight") or 2
                            }
                        }
                        
    return {
        "nodes": list(nodes.values()),
        "edges": list(edges.values())
    }


@router.post("/sync")
def trigger_graph_sync(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Clears Neo4j and triggers database synchronization from SQL on-demand.
    """
    if not neo4j_db.driver:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Neo4j driver is not initialized. Database offline."
        )
        
    result = sync_sql_to_neo4j(db)
    if result.get("status") == "success":
        return {
            "status": "success",
            "message": f"Successfully synchronized database. Created {result.get('nodes_created')} nodes and {result.get('edges_created')} relationships."
        }
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.get("message", "Error executing synchronization.")
        )


@router.post("/query")
def run_custom_cypher(
    req: CypherQueryRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Executes a raw Cypher query string on Neo4j, parses records,
    and returns a Cytoscape.js formatted network graph representation.
    """
    if not neo4j_db.driver:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Neo4j driver is not initialized. Database offline."
        )
        
    params = req.params or {}
    try:
        with neo4j_db.driver.session() as session:
            result = session.run(req.query, **params)
            records = list(result)
            return format_neo4j_to_cytoscape(records)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cypher Syntax / Execution Error: {str(e)}"
        )


@router.post("/generate")
def generate_and_run_cypher_template(
    req: CypherGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Generates a Cypher query from a predefined template (shortest_path, co_accused, etc.),
    runs it, and returns the query text together with formatted nodes and edges.
    """
    if not neo4j_db.driver:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Neo4j driver is not initialized. Database offline."
        )
        
    template = req.template.lower()
    params = req.params
    
    # 1. Map template to Cypher query
    if template == "shortest_path":
        # Shortest path between two nodes (e.g. source suspect and target suspect by name or id)
        source = params.get("source")
        target = params.get("target")
        if not source or not target:
            raise HTTPException(status_code=400, detail="shortest_path requires 'source' and 'target' parameters")
            
        cypher = """
        MATCH (src:Person {name: $source})
        MATCH (tgt:Person {name: $target})
        MATCH p = shortestPath((src)-[*1..6]-(tgt))
        RETURN p
        """
        query_params = {"source": source, "target": target}
        
    elif template == "co_accused":
        # Find all suspects and victims associated with case files for a suspect name
        name = params.get("name")
        if not name:
            raise HTTPException(status_code=400, detail="co_accused requires 'name' parameter")
            
        cypher = """
        MATCH (s:Person {name: $name})-[:INVOLVED_IN]->(c:Crime)
        OPTIONAL MATCH (co:Person)-[r:INVOLVED_IN]->(c)
        OPTIONAL MATCH (v:Victim)-[vr:VICTIM_OF]->(c)
        RETURN s, c, co, r, v, vr
        """
        query_params = {"name": name}
        
    elif template == "financial_flows":
        # Trace bank accounts transacted in an incident
        fir_number = params.get("fir_number")
        if not fir_number:
            raise HTTPException(status_code=400, detail="financial_flows requires 'fir_number' parameter")
            
        cypher = """
        MATCH (c:Crime {fir_number: $fir_number})<-[r:TRANSACTED_IN]-(ba:BankAccount)
        OPTIONAL MATCH (s:Person:Suspect)-[sf:FINANCIAL]->(ba)
        RETURN c, r, ba, s, sf
        """
        query_params = {"fir_number": fir_number}
        
    elif template == "entity_network":
        # Prepopulate network N hops around an entity by name
        name = params.get("name")
        hops = int(params.get("hops", 1))
        if not name:
            raise HTTPException(status_code=400, detail="entity_network requires 'name' parameter")
        if hops < 1 or hops > 3:
            raise HTTPException(status_code=400, detail="'hops' must be between 1 and 3")
            
        cypher = f"""
        MATCH (n:Person {{name: $name}})
        MATCH p = (n)-[*1..{hops}]-(m)
        RETURN p
        """
        query_params = {"name": name}
        
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown Cypher template: {template}"
        )
        
    # 2. Run the generated query
    try:
        with neo4j_db.driver.session() as session:
            result = session.run(cypher, **query_params)
            records = list(result)
            graph_data = format_neo4j_to_cytoscape(records)
            return {
                "cypher": cypher.strip(),
                "data": graph_data
            }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error executing template query: {str(e)}"
        )


@router.get("/stats")
def get_graph_stats(current_user: User = Depends(get_current_user)):
    """
    Returns quick aggregate statistics regarding Neo4j database content.
    """
    if not neo4j_db.driver:
        return {
            "status": "offline",
            "nodes": 0,
            "relationships": 0,
            "labels": {}
        }
        
    try:
        with neo4j_db.driver.session() as session:
            node_count = session.run("MATCH (n) RETURN count(n) AS c").single()["c"]
            rel_count = session.run("MATCH ()-[r]->() RETURN count(r) AS c").single()["c"]
            
            # Label distribution
            labels_res = session.run("MATCH (n) UNWIND labels(n) AS label RETURN label, count(*) AS c")
            labels = {row["label"]: row["c"] for row in labels_res}
            
            return {
                "status": "online",
                "nodes": node_count,
                "relationships": rel_count,
                "labels": labels
            }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e)
        }
