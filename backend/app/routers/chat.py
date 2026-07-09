import re
import asyncio
import json
from fastapi import APIRouter, Depends, HTTPException, Body
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

from app.database import get_db
from app.models import User
from app.routers.auth import get_current_user
from app.models.fir import FIR
from app.models.suspect import Suspect
from app.models.victim import Victim
from app.models.vehicle import Vehicle
from app.models.evidence import Evidence
from app.models.crime_location import CrimeLocation
from app.models.crime_category import CrimeCategory
from app.database_neo4j import neo4j_db
from app.core.translation import detect_language, IndicTransTranslator

router = APIRouter()

class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = "default-session"
    language: Optional[str] = None

# In-memory session history: session_id -> { "history": [...], "last_entity": {...} }
chat_sessions: Dict[str, Dict[str, Any]] = {}

def get_session_state(session_id: str) -> Dict[str, Any]:
    if session_id not in chat_sessions:
        chat_sessions[session_id] = {
            "history": [],
            "last_entity": None
        }
    return chat_sessions[session_id]

def search_database_context(db: Session, message: str, last_entity: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """
    RAG utility to scan database models based on keywords, entity IDs, or pronouns.
    Returns retrieved context data and the updated last_referenced_entity state.
    """
    context = {}
    new_entity = last_entity

    # 1. Regex search for FIR cases (e.g. FIR-2026-0001)
    fir_match = re.search(r"\b(FIR-\d{4}-\d{4})\b", message, re.IGNORECASE)
    if not fir_match:
        # Check shorter format like "FIR 0001" or "case 0002"
        short_match = re.search(r"\bcase\s*(\d{1,4})\b|\bfir\s*(\d{1,4})\b", message, re.IGNORECASE)
        if short_match:
            digits = short_match.group(1) or short_match.group(2)
            matched_fir_num = f"FIR-2026-{int(digits):04d}"
        else:
            matched_fir_num = None
    else:
        matched_fir_num = fir_match.group(1).upper()

    # 2. Pronoun resolution based on session memory
    is_pronoun_followup = False
    if not matched_fir_num and last_entity:
        # Check for pronouns pointing to the last entity
        if re.search(r"\b(that case|the case|this case|about it|its details)\b", message, re.IGNORECASE):
            if last_entity["type"] == "fir":
                matched_fir_num = last_entity["identifier"]
                is_pronoun_followup = True

    # Process FIR match
    if matched_fir_num:
        fir = db.query(FIR).filter(FIR.fir_number.like(f"%{matched_fir_num}%")).first()
        if fir:
            location = db.query(CrimeLocation).filter(CrimeLocation.location_id == fir.location_id).first()
            evidences = db.query(Evidence).filter(Evidence.fir_id == fir.fir_id).all()
            
            context["fir"] = {
                "fir_number": fir.fir_number,
                "crime_datetime": fir.crime_datetime.isoformat() if fir.crime_datetime else "Unknown",
                "description": fir.description,
                "status": fir.status,
                "location": location.address if location else "Unknown",
                "evidence_count": len(evidences)
            }
            new_entity = {"type": "fir", "id": fir.fir_id, "identifier": fir.fir_number}
            return {
                "source": "sql_fir",
                "context": context,
                "entity": new_entity,
                "is_followup": is_pronoun_followup
            }

    # 3. Check for specific Suspect mentions (by name or ID)
    suspects = db.query(Suspect).all()
    matched_suspect = None
    for s in suspects:
        # check if suspect name is in user query
        if s.name.lower() in message.lower():
            matched_suspect = s
            break
            
    # Resolve pronoun to last suspect
    if not matched_suspect and last_entity and last_entity["type"] == "suspect":
        if re.search(r"\b(him|her|this suspect|that suspect|wanted status|the suspect)\b", message, re.IGNORECASE):
            matched_suspect = db.query(Suspect).filter(Suspect.suspect_id == last_entity["id"]).first()
            is_pronoun_followup = True

    if matched_suspect:
        context["suspect"] = {
            "name": matched_suspect.name,
            "suspect_id": matched_suspect.suspect_id,
            "age": matched_suspect.age,
            "phone_number": matched_suspect.phone_number,
            "wanted_status": matched_suspect.wanted_status,
            "status": matched_suspect.status
        }
        new_entity = {"type": "suspect", "id": matched_suspect.suspect_id, "identifier": matched_suspect.name}
        return {
            "source": "sql_suspect",
            "context": context,
            "entity": new_entity,
            "is_followup": is_pronoun_followup
        }

    # 4. Check for general Suspect list inquiry
    if re.search(r"\b(suspects|wanted list|list of suspects)\b", message, re.IGNORECASE):
        active_suspects = db.query(Suspect).limit(5).all()
        context["suspects_list"] = [
            {"name": s.name, "wanted": s.wanted_status, "status": s.status}
            for s in active_suspects
        ]
        return {"source": "sql_suspects_list", "context": context, "entity": last_entity, "is_followup": False}

    # 5. Check for Vehicle inquiries
    if re.search(r"\b(vehicle|vehicles|car|license plate|plate)\b", message, re.IGNORECASE):
        # Scan for license plate patterns
        plate_match = re.search(r"\b([A-Z]{2}[-\s]?\d{2}[-\s]?[A-Z]{1,2}[-\s]?\d{4})\b", message, re.IGNORECASE)
        if plate_match:
            plate = plate_match.group(1).upper()
            v = db.query(Vehicle).filter(Vehicle.license_plate.like(f"%{plate}%")).first()
        else:
            v = db.query(Vehicle).first()
            
        if v:
            context["vehicle"] = {
                "license_plate": v.license_plate,
                "model": v.model,
                "color": v.color,
                "owner_name": v.owner_name,
                "status": v.status
            }
            new_entity = {"type": "vehicle", "id": v.vehicle_id, "identifier": v.license_plate}
            return {"source": "sql_vehicle", "context": context, "entity": new_entity, "is_followup": False}

    # 6. Check for Crime Category analysis
    categories = db.query(CrimeCategory).all()
    matched_cat = None
    for cat in categories:
        if cat.category_name.lower() in message.lower():
            matched_cat = cat
            break
            
    if matched_cat:
        # count incidents of this category
        cnt = db.query(FIR).filter(FIR.category_id == matched_cat.category_id, FIR.is_active == True).count()
        context["category"] = {
            "name": matched_cat.category_name,
            "severity_level": matched_cat.severity_level,
            "total_cases": cnt
        }
        new_entity = {"type": "category", "id": matched_cat.category_id, "identifier": matched_cat.category_name}
        return {"source": "sql_category", "context": context, "entity": new_entity, "is_followup": False}

    # 7. Check for Syndicate/Neo4j graph connections
    if re.search(r"\b(graph|connections|network|neo4j|relations|syndicate)\b", message, re.IGNORECASE):
        # Pull stats from Neo4j if available
        if neo4j_db.driver:
            try:
                with neo4j_db.driver.session() as session:
                    res = session.run("MATCH (n) RETURN count(n) as node_count")
                    node_cnt = res.single()["node_count"]
                    res_rel = session.run("MATCH ()-[r]->() RETURN count(r) as rel_count")
                    rel_cnt = res_rel.single()["rel_count"]
                    context["graph_stats"] = {
                        "status": "online",
                        "nodes": node_cnt,
                        "relationships": rel_cnt
                    }
            except Exception:
                context["graph_stats"] = {"status": "offline_error", "nodes": 0, "relationships": 0}
        else:
            context["graph_stats"] = {"status": "offline_fallback", "nodes": 12, "relationships": 14}
            
        return {"source": "graph_network", "context": context, "entity": last_entity, "is_followup": False}

    # Default: General database statistics
    cases_cnt = db.query(FIR).filter(FIR.is_active == True).count()
    suspects_cnt = db.query(Suspect).count()
    vehicles_cnt = db.query(Vehicle).count()
    context["database_overview"] = {
        "active_firs": cases_cnt,
        "monitored_suspects": suspects_cnt,
        "tracked_vehicles": vehicles_cnt
    }
    return {"source": "sql_database_overview", "context": context, "entity": last_entity, "is_followup": False}


def generate_streaming_response_content(user_query: str, search_result: Dict[str, Any]) -> tuple[str, List[str]]:
    """
    Compiles the response text based on retrieved context and creates 3 relevant suggested follow-up questions.
    """
    source = search_result["source"]
    context = search_result["context"]
    
    response_text = ""
    suggested_follow_ups = []
    
    if source == "sql_fir":
        fir_info = context["fir"]
        response_text = (
            f"### Crime Vision RAG Retrieval: Case File Found\n\n"
            f"Here are the coordinates and intelligence details for **{fir_info['fir_number']}**:\n\n"
            f"- **Date & Time**: {fir_info['crime_datetime']}\n"
            f"- **Status**: `{fir_info['status']}`\n"
            f"- **Crime Location**: {fir_info['location']}\n"
            f"- **Active Evidence**: {fir_info['evidence_count']} tracked items\n\n"
            f"**Case Incident Summary**:\n"
            f"\"{fir_info['description']}\"\n\n"
            f"The incident is logged in the intelligence ledger and is open for investigation."
        )
        suggested_follow_ups = [
            f"Who are the suspects linked to {fir_info['fir_number']}?",
            f"Show evidence items for {fir_info['fir_number']}",
            f"List all locations involved in this district"
        ]
        
    elif source == "sql_suspect":
        s = context["suspect"]
        response_text = (
            f"### Crime Vision RAG Retrieval: Suspect File Found\n\n"
            f"Here is the surveillance file for **{s['name']}** (ID: `SUS-{s['suspect_id']:03d}`):\n\n"
            f"- **Age**: {s['age']} years old\n"
            f"- **Contact Number**: {s['phone_number'] or 'Not Registered'}\n"
            f"- **Surveillance Clear**: `{s['status']}`\n"
            f"- **Warrant Status**: **{s['wanted_status'].upper()}**\n\n"
            f"The suspect profile is indexed in the criminal link matrix."
        )
        suggested_follow_ups = [
            f"Are there any vehicles registered to {s['name']}?",
            f"Show bank accounts linked to {s['name']}",
            f"What cases mention {s['name']}?"
        ]
        
    elif source == "sql_suspects_list":
        list_str = "\n".join([
            f"- **{item['name']}** (Warrant: `{item['wanted']}` // Status: `{item['status']}`)"
            for item in context["suspects_list"]
        ])
        response_text = (
            f"### Surveillance Register Index\n\n"
            f"Here are the top active suspects flagged in the intelligence database:\n\n"
            f"{list_str}\n\n"
            f"Select any suspect to drill down into associated telephone, vehicle, and bank transactions."
        )
        suggested_follow_ups = [
            "Who is the most wanted suspect?",
            "Show details of the first suspect",
            "Show graph connections for suspects"
        ]
        
    elif source == "sql_vehicle":
        v = context["vehicle"]
        response_text = (
            f"### Crime Vision RAG Retrieval: Vehicle Ledger\n\n"
            f"A match was found for the vehicle inquiry:\n\n"
            f"- **License Plate**: `{v['license_plate']}`\n"
            f"- **Make & Model**: {v['color']} {v['model']}\n"
            f"- **Owner on Record**: {v['owner_name']}\n"
            f"- **Impound status**: `{v['status']}`\n\n"
            f"This vehicle is indexed in the automated license plate scanner system."
        )
        suggested_follow_ups = [
            f"Check if {v['owner_name']} is an active suspect",
            "Are there any FIRs mentioning this vehicle?",
            "List recent vehicle impound alerts"
        ]
        
    elif source == "sql_category":
        c = context["category"]
        response_text = (
            f"### Crime Category Index\n\n"
            f"Details for category classification **{c['name']}**:\n\n"
            f"- **Assigned Severity Rating**: `{c['severity_level']}`\n"
            f"- **Total Active Incidents (FIR)**: {c['total_cases']} cases\n\n"
            f"This category belongs to the high-priority surveillance ledger."
        )
        suggested_follow_ups = [
            f"Show cases related to {c['name']}",
            f"Which hotspot has the highest rate of {c['name']}?",
            "Run predictive forecast for next month"
        ]
        
    elif source == "graph_network":
        g = context["graph_stats"]
        response_text = (
            f"### Criminal Network Syndicate Graph (Neo4j)\n\n"
            f"The Neo4j database driver connection status is **{g['status'].upper()}**:\n\n"
            f"- **Node Entities Count**: {g['nodes']}\n"
            f"- **Relationship Linkages Count**: {g['relationships']}\n\n"
            f"Use the Cypher Console tab under the **Criminal Network** menu to execute custom graph paths or shortest path equations."
        )
        suggested_follow_ups = [
            "Show shortest path between suspects",
            "Sync Neo4j graph database",
            "Retrieve latest graph query stats"
        ]
        
    else:  # sql_database_overview
        o = context["database_overview"]
        response_text = (
            f"### CrimeVision AI Assistant Online\n\n"
            f"Welcome to the AI tactical query console. I am connected to the live database catalog containing:\n\n"
            f"- **{o['active_firs']}** active FIR case logs\n"
            f"- **{o['monitored_suspects']}** tracked suspect profiles\n"
            f"- **{o['tracked_vehicles']}** registered vehicles in logs\n\n"
            f"Ask me about specific case files (e.g. *\"details of FIR-2026-0001\"*), suspect registers (*\"details of Ram Singh\"*), or general trends."
        )
        suggested_follow_ups = [
            "Show details of FIR-2026-0001",
            "Show list of active suspects",
            "Show Neo4j graph database status"
        ]
        
    return response_text, suggested_follow_ups


@router.post("/stream")
async def chat_stream(
    payload: ChatMessage = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    POST streaming endpoint returning Server-Sent Events (SSE).
    Streams answer word-by-word, ending with a JSON envelope containing follow-up recommendations.
    """
    session_id = payload.session_id or "default-session"
    user_query = payload.message
    
    # Detect active language from override selection or query character check
    selected_lang = payload.language
    input_lang = detect_language(user_query)
    active_lang = selected_lang if selected_lang in ["en", "kn"] else input_lang
    
    # Translate query to English for parser pipeline if Kannada was typed
    parser_query = user_query
    if input_lang == "kn":
        parser_query = IndicTransTranslator.translate(user_query, "kn", "en")
        
    # Retrieve session memory
    session_state = get_session_state(session_id)
    last_entity = session_state["last_entity"]
    
    # Execute RAG query retrieval with parsed query
    search_result = search_database_context(db, parser_query, last_entity)
    
    # Update entity memory
    session_state["last_entity"] = search_result["entity"]
    
    # Record history
    session_state["history"].append({"role": "user", "content": user_query})
    
    # Compile response text and suggestions
    response_text, suggested_follow_ups = generate_streaming_response_content(parser_query, search_result)
    
    # Translate response strings back to Kannada if active language is Kannada
    if active_lang == "kn":
        response_text = IndicTransTranslator.translate(response_text, "en", "kn")
        suggested_follow_ups = [
            IndicTransTranslator.translate(q, "en", "kn")
            for q in suggested_follow_ups
        ]
        
    # Add response to history
    session_state["history"].append({"role": "assistant", "content": response_text})

    async def stream_generator():
        # Yield tokens word by word to simulate streaming
        words = response_text.split(" ")
        for i, word in enumerate(words):
            # Form SSE chunk
            chunk = word + (" " if i < len(words) - 1 else "")
            event_data = {
                "type": "token",
                "content": chunk
            }
            yield f"data: {json.dumps(event_data)}\n\n"
            # Small realistic latency delay
            await asyncio.sleep(0.02)
            
        # Yield final parameters
        final_envelope = {
            "type": "done",
            "suggested_follow_ups": suggested_follow_ups,
            "referenced_entity": search_result["entity"]
        }
        yield f"data: {json.dumps(final_envelope)}\n\n"

    return StreamingResponse(
        stream_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
