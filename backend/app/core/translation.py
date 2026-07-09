import re
from typing import Dict

# Bidirectional glossaries for IndicTrans local simulation
GLOSSARY_EN_TO_KN: Dict[str, str] = {
    # System & headers
    "### Crime Vision RAG Retrieval: Case File Found": "### ಕ್ರೈಮ್ ವಿಷನ್ RAG ಹುಡುಕಾಟ: ಪ್ರಕರಣದ ಕಡತ ಕಂಡುಬಂದಿದೆ",
    "### Crime Vision RAG Retrieval: Suspect File Found": "### ಕ್ರೈಮ್ ವಿಷನ್ RAG ಹುಡುಕಾಟ: ಶಂಕಿತ ವ್ಯಕ್ತಿಯ ಕಡತ ಕಂಡುಬಂದಿದೆ",
    "### Surveillance Register Index": "### ಕಣ್ಗಾವಲು ರಿಜಿಸ್ಟರ್ ಸೂಚ್ಯಂಕ",
    "### Crime Vision RAG Retrieval: Vehicle Ledger": "### ಕ್ರೈಮ್ ವಿಷನ್ RAG ಹುಡುಕಾಟ: ವಾಹನದ ಖಾತೆ ಪುಸ್ತಕ",
    "### Crime Category Index": "### ಅಪರಾಧ ವರ್ಗ ಸೂಚ್ಯಂಕ",
    "### Criminal Network Syndicate Graph (Neo4j)": "### ಅಪರಾಧ ಜಾಲದ ಸಿಂಡಿಕೇಟ್ ನಕ್ಷೆ (Neo4j)",
    "### CrimeVision AI Assistant Online": "### ಕ್ರೈಮ್‌ವಿಷನ್ ಎಐ ಸಹಾಯಕ ಆನ್‌ಲೈನ್",
    
    # Generic descriptors
    "Here are the coordinates and intelligence details for": "ಇದರ ಸಮನ್ವಯ ಮತ್ತು ಗುಪ್ತಚರ ವಿವರಗಳು ಇಲ್ಲಿವೆ:",
    "Here is the surveillance file for": "ಇದರ ಕಣ್ಗಾವಲು ಕಡತ ಇಲ್ಲಿದೆ:",
    "Here are the top active suspects flagged in the intelligence database:": "ಗುಪ್ತಚರ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಗುರುತಿಸಲಾದ ಪ್ರಮುಖ ಸಕ್ರಿಯ ಶಂಕಿತರು ಇಲ್ಲಿವೆ:",
    "A match was found for the vehicle inquiry:": "ವಾಹನದ ವಿಚಾರಣೆಗೆ ಹೊಂದಾಣಿಕೆಯೊಂದು ಕಂಡುಬಂದಿದೆ:",
    "Details for category classification": "ವರ್ಗೀಕರಣದ ವಿವರಗಳು:",
    "Welcome to the AI tactical query console. I am connected to the live database catalog containing:": "ಎಐ ಯುದ್ಧತಂತ್ರದ ವಿಚಾರಣಾ ನಿಯಂತ್ರಣಕ್ಕೆ ಸುಸ್ವಾಗತ. ನಾನು ಲೈವ್ ಡೇಟಾಬೇಸ್ ಕ್ಯಾಟಲಾಗ್‌ಗೆ ಸಂಪರ್ಕ ಹೊಂದಿದ್ದೇನೆ:",
    
    # Labels
    "Date & Time": "ದಿನಾಂಕ ಮತ್ತು ಸಮಯ",
    "Status": "ಸ್ಥಿತಿ",
    "Crime Location": "ಅಪರಾಧದ ಸ್ಥಳ",
    "Active Evidence": "ಸಕ್ರಿಯ ಪುರಾವೆ",
    "tracked items": "ಟ್ರ್ಯಾಕ್ ಮಾಡಿದ ವಸ್ತುಗಳು",
    "Case Incident Summary": "ಪ್ರಕರಣದ ಘಟನೆಯ ಸಾರಾಂಶ",
    "The incident is logged in the intelligence ledger and is open for investigation.": "ಈ ಘಟನೆಯನ್ನು ಗುಪ್ತಚರ ಖಾತೆ ಪುಸ್ತಕದಲ್ಲಿ ದಾಖಲಿಸಲಾಗಿದೆ ಮತ್ತು ತನಿಖೆಗೆ ಮುಕ್ತವಾಗಿದೆ.",
    
    "Age": "ವಯಸ್ಸು",
    "years old": "ವರ್ಷಗಳು",
    "Contact Number": "ಸಂಪರ್ಕ ಸಂಖ್ಯೆ",
    "Not Registered": "ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿಲ್ಲ",
    "Surveillance Clear": "ಕಣ್ಗಾವಲು ತೆರವುಗೊಳಿಸಲಾಗಿದೆ",
    "Warrant Status": "ವಾರಂಟ್ ಸ್ಥಿತಿ",
    "The suspect profile is indexed in the criminal link matrix.": "ಶಂಕಿತ ವ್ಯಕ್ತಿಯ ಪ್ರೊಫೈಲ್ ಅನ್ನು ಕ್ರಿಮಿನಲ್ ಲಿಂಕ್ ಮ್ಯಾಟ್ರಿಕ್ಸ್‌ನಲ್ಲಿ ಸೂಚ್ಯಂಕ ಮಾಡಲಾಗಿದೆ.",
    
    "Select any suspect to drill down into associated telephone, vehicle, and bank transactions.": "ಸಂಪರ್ಕಿತ ದೂರವಾಣಿ, ವಾಹನ ಮತ್ತು ಬ್ಯಾಂಕ್ ವಹಿವಾಟುಗಳನ್ನು ವಿವರವಾಗಿ ಪರಿಶೀಲಿಸಲು ಯಾವುದೇ ಶಂಕಿತರನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    
    "License Plate": "ಪರವಾನಗಿ ಸಂಖ್ಯೆ",
    "Make & Model": "ತಯಾರಿಕೆ ಮತ್ತು ಮಾದರಿ",
    "Owner on Record": "ದಾಖಲೆಯಲ್ಲಿನ ಮಾಲೀಕರು",
    "Impound status": "ಜಪ್ತಿ ಸ್ಥಿತಿ",
    "This vehicle is indexed in the automated license plate scanner system.": "ಈ ವಾಹನವನ್ನು ಸ್ವಯಂಚಾಲಿತ ಪರವಾನಗಿ ಸಂಖ್ಯೆ ಸ್ಕ್ಯಾನರ್ ವ್ಯವಸ್ಥೆಯಲ್ಲಿ ಸೂಚ್ಯಂಕ ಮಾಡಲಾಗಿದೆ.",
    
    "Assigned Severity Rating": "ನಿಯೋಜಿಸಲಾದ ಗಂಭೀರತೆಯ ರೇಟಿಂಗ್",
    "Total Active Incidents (FIR)": "ಒಟ್ಟು ಸಕ್ರಿಯ ಘಟನೆಗಳು (ಎಫ್‌ಐಆರ್)",
    "cases": "ಪ್ರಕರಣಗಳು",
    "This category belongs to the high-priority surveillance ledger.": "ಈ ವರ್ಗವು ಹೆಚ್ಚಿನ ಆದ್ಯತೆಯ ಕಣ್ಗಾವಲು ಪುಸ್ತಕಕ್ಕೆ ಸೇರಿದೆ.",
    
    "The Neo4j database driver connection status is": "Neo4j ಡೇಟಾಬೇಸ್ ಡ್ರೈವರ್ ಸಂಪರ್ಕ ಸ್ಥಿತಿ ಹೀಗಿದೆ:",
    "Node Entities Count": "ನೋಡ್ ಎಂಟಿಟಿಗಳ ಸಂಖ್ಯೆ",
    "Relationship Linkages Count": "ಸಂಬಂಧಗಳ ಸಂಪರ್ಕಗಳ ಸಂಖ್ಯೆ",
    "Use the Cypher Console tab under the **Criminal Network** menu to execute custom graph paths or shortest path equations.": "ಕಸ್ಟಮ್ ಗ್ರಾಫ್ ಮಾರ್ಗಗಳು ಅಥವಾ ಶಾರ್ಟೆಸ್ಟ್ ಪಾಥ್ ಸಮೀಕರಣಗಳನ್ನು ಚಲಾಯಿಸಲು **ಅಪರಾಧ ಜಾಲ** ಮೆನುವಿನ ಅಡಿಯಲ್ಲಿರುವ ಸೈಫರ್ ಕನ್ಸೋಲ್ ಟ್ಯಾಬ್ ಬಳಸಿ.",
    
    "active FIR case logs": "ಸಕ್ರಿಯ ಎಫ್‌ಐಆರ್ ಪ್ರಕರಣದ ದಾಖಲೆಗಳು",
    "tracked suspect profiles": "ಟ್ರ್ಯಾಕ್ ಮಾಡಿದ ಶಂಕಿತ ವ್ಯಕ್ತಿಯ ಪ್ರೊಫೈಲ್‌ಗಳು",
    "registered vehicles in logs": "ದಾಖಲೆಗಳಲ್ಲಿ ನೋಂದಾಯಿಸಲಾದ ವಾಹನಗಳು",
    "Ask me about specific case files (e.g. *\"details of FIR-2026-0001\"*), suspect registers (*\"details of Ram Singh\"*), or general trends.": "Automated RAG ವ್ಯವಸ್ಥೆಯ ಕಡತಗಳು (ಉದಾಹರಣೆಗೆ *\"details of FIR-2026-0001\"*), ಶಂಕಿತರ ರೆಜಿಸ್ಟರ್‌ಗಳು (*\"details of Ram Singh\"*), ಅಥವಾ ಸಾಮಾನ್ಯ ಪ್ರವೃತ್ತಿಗಳ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಿ.",
    
    # Common words & roles
    "Active": "ಸಕ್ರಿಯ",
    "Closed": "ಮುಚ್ಚಲಾಗಿದೆ",
    "Under Investigation": "ತನಿಖೆಯಲ್ಲಿದೆ",
    "Draft": "ಕರಡು",
    "Open": "ತೆರೆದಿದೆ",
    "Pending Review": "ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ",
    "Approved": "ಅನುಮೋದಿಸಲಾಗಿದೆ",
    "High": "ಹೆಚ್ಚು",
    "Medium": "ಮಧ್ಯಮ",
    "Low": "ಕಡಿಮೆ",
    "Critical": "ನಿರ್ಣಾಯಕ",
    "Warrant": "ವಾರಂಟ್",
    "Status": "ಸ್ಥಿತಿ",
    "Admin": "ನಿರ್ವಾಹಕರು",
    "Officer": "ಅಧಿಕಾರಿ",
    "Analyst": "ವಿಶ್ಲೇಷಕರು",
    
    # Follow-ups (English to Kannada)
    "Who are the suspects linked to {fir_number}?": "{fir_number} ಗೆ ಸಂಬಂಧಿಸಿದ ಶಂಕಿತರು ಯಾರು?",
    "Show evidence items for {fir_number}": "{fir_number} ರ ಪುರಾವೆಗಳನ್ನು ತೋರಿಸಿ",
    "List all locations involved in this district": "ಈ ಜಿಲ್ಲೆಯಲ್ಲಿ भागಿಯಾಗಿರುವ ಎಲ್ಲಾ ಸ್ಥಳಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಿ",
    "Are there any vehicles registered to {name}?": "{name} ಹೆಸರಿನಲ್ಲಿ ಯಾವುದೇ ವಾಹನಗಳು ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿವೆಯೇ?",
    "Show bank accounts linked to {name}": "{name} ಗೆ ಲಿಂಕ್ ಮಾಡಲಾದ ಬ್ಯಾಂಕ್ ಖಾತೆಗಳನ್ನು ತೋರಿಸಿ",
    "What cases mention {name}?": "{name} ಹೆಸರನ್ನು ಹೊಂದಿರುವ ಪ್ರಕರಣಗಳು ಯಾವುವು?",
    "Who is the most wanted suspect?": "ಅತಿ ಹೆಚ್ಚು ಬೇಕಾಗಿರುವ ಶಂಕಿತ ವ್ಯಕ್ತಿ ಯಾರು?",
    "Show details of the first suspect": "ಮೊದಲ ಶಂಕಿತ ವ್ಯಕ್ತಿಯ ವಿವರಗಳನ್ನು ತೋರಿಸಿ",
    "Show graph connections for suspects": "ಶಂಕಿತರ ಗ್ರಾಫ್ ಸಂಪರ್ಕಗಳನ್ನು ತೋರಿಸಿ",
    "Check if {name} is an active suspect": "{name} ಸಕ್ರಿಯ ಶಂಕಿತ ವ್ಯಕ್ತಿಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ",
    "Are there any FIRs mentioning this vehicle?": "ಈ ವಾಹನವನ್ನು ಉಲ್ಲೇಖಿಸುವ ಯಾವುದೇ ಎಫ್‌ಐಆರ್‌ಗಳು ಇವೆಯೇ?",
    "List recent vehicle impound alerts": "ಇತ್ತೀಚಿನ ವಾಹನ ಜಪ್ತಿ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಿ",
    "Show cases related to {name}": "{name} ಗೆ ಸಂಬಂಧಿಸಿದ ಪ್ರಕರಣಗಳನ್ನು ತೋರಿಸಿ",
    "Which hotspot has the highest rate of {name}?": "ಯಾವ ಹಾಟ್‌ಸ್ಪಾಟ್‌ನಲ್ಲಿ {name} ಅಪರಾಧ ಪ್ರಮಾಣ ಹೆಚ್ಚಾಗಿದೆ?",
    "Run predictive forecast for next month": "ಮುಂದಿನ ತಿಂಗಳ ಮುನ್ಸೂಚನೆಯನ್ನು ರನ್ ಮಾಡಿ",
    "Show shortest path between suspects": "ಶಂಕಿತರ ನಡುವಿನ ಅತಿ ಕಡಿಮೆ ದೂರದ ಮಾರ್ಗವನ್ನು ತೋರಿಸಿ",
    "Sync Neo4j graph database": "Neo4j ಗ್ರಾಫ್ ಡೇಟಾಬೇಸ್ ಸಿಂಕ್ ಮಾಡಿ",
    "Retrieve latest graph query stats": "ಇತ್ತೀಚಿನ ಗ್ರಾಫ್ ಕ್ವೆರಿ ಅಂಕಿಅಂಶಗಳನ್ನು ಹಿಂಪಡೆಯಿರಿ",
    "Show details of FIR-2026-0001": "ಎಫ್ಐಆರ್-2026-0001 ರ ವಿವರಗಳನ್ನು ತೋರಿಸಿ",
    "Show list of active suspects": "ಸಕ್ರಿಯ ಶಂಕಿತರ ಪಟ್ಟಿಯನ್ನು ತೋರಿಸಿ",
    "Show Neo4j graph database status": "Neo4j ಗ್ರಾಫ್ ಡೇಟಾಬೇಸ್ ಸ್ಥಿತಿಯನ್ನು ತೋರಿಸಿ"
}

# Mapping common Kannada search query terms to English equivalents
GLOSSARY_KN_TO_EN_TERMS = {
    r"\b(ವಿವರಗಳು|ವಿವರ|ತಿಳಿಸಿ|ಮಾಹಿತಿ)\b": "details of",
    r"\b(ಎಫ್ಐಆರ್|ಎಫ್.ಐ.ಆರ್|ಎಫ್\s*ಐ\s*ಆರ್)\b": "FIR",
    r"\b(ಶಂಕಿತ|ಶಂಕಿತರು|ಶಂಕಿತ ವ್ಯಕ್ತಿ)\b": "suspect",
    r"\b(ಸಂತ್ರಸ್ತ|ಸಂತ್ರಸ್ತರು|ಬಲಿಪಶು)\b": "victim",
    r"\b(ವಾಹನ|ಕಾರು|ಬೈಕು)\b": "vehicle",
    r"\b(ಶಸ್ತ್ರಾಸ್ತ್ರ|ಬಂದೂಕು|ಕತ್ತಿ)\b": "weapon",
    r"\b(ಸ್ಥಳ|ಹಾಟ್‌ಸ್ಪಾಟ್|ಹಾಟ್\s*ಸ್ಪಾಟ್)\b": "location",
    r"\b(ಸ್ಥಿತಿ|ಪ್ರಗತಿ)\b": "status",
    r"\b(ಪಟ್ಟಿಯನ್ನು ತೋರಿಸಿ|ಪಟ್ಟಿ ಮಾಡಿ|ತೋರಿಸಿ)\b": "show list of",
    r"\b(ಸಕ್ರಿಯ ಶಂಕಿತರ)\b": "active suspects",
    r"\b(ಅಪರಾಧ ಜಾಲ|ಗ್ರಾಫ್|ಸಂಬಂಧಗಳು)\b": "graph connections",
}

def detect_language(text: str) -> str:
    """
    Detects the language of the query. If it contains characters from the
    Kannada Unicode range (\u0C80-\u0CFF), returns "kn", otherwise "en".
    """
    for char in text:
        if '\u0c80' <= char <= '\u0cff':
            return "kn"
    return "en"

class IndicTransTranslator:
    @staticmethod
    def translate(text: str, source: str, target: str) -> str:
        """
        Translates text from source to target. In this offline simulation of
        IndicTrans, it resolves queries using rule-based glossary mapping and template
        regex replacements.
        """
        if not text or source == target:
            return text
            
        if source == "kn" and target == "en":
            # Translate Kannada queries to English so the RAG parser can run correctly
            translated = text
            
            # Direct replacements to avoid Unicode word boundary regex bugs
            translated = translated.replace("ಎಫ್.ಐ.ಆರ್", "FIR")
            translated = translated.replace("ಎಫ್ಐಆರ್", "FIR")
            translated = translated.replace("ಎಫ್ ಐ ಆರ್", "FIR")
            
            translated = translated.replace("ವಿವರಗಳು", "details of")
            translated = translated.replace("ವಿವರ", "details of")
            translated = translated.replace("ತಿಳಿಸಿ", "details of")
            translated = translated.replace("ಮಾಹಿತಿ", "details of")
            
            translated = translated.replace("ಶಂಕಿತ ವ್ಯಕ್ತಿ", "suspect")
            translated = translated.replace("ಶಂಕಿತರು", "suspect")
            translated = translated.replace("ಶಂಕಿತ", "suspect")
            
            translated = translated.replace("ಸಂತ್ರಸ್ತರು", "victim")
            translated = translated.replace("ಸಂತ್ರಸ್ತ", "victim")
            translated = translated.replace("ಬಲಿಪಶು", "victim")
            
            translated = translated.replace("ವಾಹನ", "vehicle")
            translated = translated.replace("ಕಾರು", "vehicle")
            translated = translated.replace("ಬೈಕು", "vehicle")
            
            translated = translated.replace("ಶಸ್ತ್ರಾಸ್ತ್ರ", "weapon")
            translated = translated.replace("ಬಂದೂಕು", "weapon")
            translated = translated.replace("ಕತ್ತಿ", "weapon")
            
            translated = translated.replace("ಹಾಟ್‌ಸ್ಪಾಟ್", "location")
            translated = translated.replace("ಹಾಟ್ ಸ್ಪಾಟ್", "location")
            translated = translated.replace("ಸ್ಥಳ", "location")
            
            translated = translated.replace("ಪ್ರಗತಿ", "status")
            translated = translated.replace("ಸ್ಥಿತಿ", "status")
            
            translated = translated.replace("ಪಟ್ಟಿಯನ್ನು ತೋರಿಸಿ", "show list of")
            translated = translated.replace("ಪಟ್ಟಿ ಮಾಡಿ", "show list of")
            translated = translated.replace("ತೋರಿಸಿ", "show list of")
            
            translated = translated.replace("ಸಕ್ರಿಯ ಶಂಕಿತರ", "active suspects")
            
            translated = translated.replace("ಅಪರಾಧ ಜಾಲ", "graph connections")
            translated = translated.replace("ಗ್ರಾಫ್", "graph connections")
            translated = translated.replace("ಸಂಬಂಧಗಳು", "graph connections")
                
            # Replace Kannada numbers with English numbers (e.g. ೦-೯ to 0-9)
            kn_digits = "೦೧೨೩೪೫೬೭೮೯"
            for idx, digit in enumerate(kn_digits):
                translated = translated.replace(digit, str(idx))
                
            # Map Kannada-style FIR numbers to normal English format:
            # e.g. "FIR-2026-0001"
            translated = re.sub(r"FIR\s*-\s*(\d+)\s*-\s*(\d+)", r"FIR-\1-\2", translated, flags=re.IGNORECASE)
            
            return translated

        elif source == "en" and target == "kn":
            # Translate English text to Kannada
            # First, check direct match in glossary
            clean_text = text.strip()
            if clean_text in GLOSSARY_EN_TO_KN:
                return GLOSSARY_EN_TO_KN[clean_text]
                
            # If not direct match, check templates by replacing variables
            # E.g. "Who are the suspects linked to FIR-2026-0001?"
            for template_en, template_kn in GLOSSARY_EN_TO_KN.items():
                # Create regex pattern by replacing placeholder variables
                # like {name} or {fir_number} with capture groups
                regex_pattern = re.sub(r"\\\{[a-zA-Z_]+\\\}", "(.+)", re.escape(template_en))
                match = re.match("^" + regex_pattern + "$", clean_text, re.IGNORECASE)
                if match:
                    # Replace the capture groups in Kannada template
                    result_kn = template_kn
                    placeholders = re.findall(r"\{[a-zA-Z_]+\}", template_kn)
                    for idx, ph in enumerate(placeholders):
                        if idx < len(match.groups()):
                            val = match.group(idx + 1)
                            # Translate the placeholder value itself if possible (like a name or category)
                            translated_val = GLOSSARY_EN_TO_KN.get(val, val)
                            result_kn = result_kn.replace(ph, translated_val)
                    return result_kn
            
            # Rule-based replacements for dynamic paragraphs (like RAG case status answers)
            translated = text
            
            # Replace phrases
            phrases_map = {
                r"\bHere are the coordinates and intelligence details for\b": "ಇದರ ಸಮನ್ವಯ ಮತ್ತು ಗುಪ್ತಚರ ವಿವರಗಳು ಇಲ್ಲಿವೆ:",
                r"\bHere is the surveillance file for\b": "ಇದರ ಕಣ್ಗಾವಲು ಕಡತ ಇಲ್ಲಿದೆ:",
                r"\bA match was found for the vehicle inquiry:\b": "ವಾಹನದ ವಿಚಾರಣೆಗೆ ಹೊಂದಾಣಿಕೆಯೊಂದು ಕಂಡುಬಂದಿದೆ:",
                r"\bDetails for category classification\b": "ವರ್ಗೀಕರಣದ ವಿವರಗಳು:",
                r"\bWelcome to the AI tactical query console\b": "ಎಐ ಯುದ್ಧತಂತ್ರದ ವಿಚಾರಣಾ ನಿಯಂತ್ರಣಕ್ಕೆ ಸುಸ್ವಾಗತ",
                r"\bDate & Time\b": "ದಿನಾಂಕ ಮತ್ತು ಸಮಯ",
                r"\bStatus\b": "ಸ್ಥಿತಿ",
                r"\bImpound status\b": "ಜಪ್ತಿ ಸ್ಥಿತಿ",
                r"\bCrime Location\b": "ಅಪರಾಧದ ಸ್ಥಳ",
                r"\bActive Evidence\b": "ಸಕ್ರಿಯ ಪುರಾವೆ",
                r"\btracked items\b": "ಟ್ರ್ಯಾಕ್ ಮಾಡಿದ ವಸ್ತುಗಳು",
                r"\bCase Incident Summary\b": "ಪ್ರಕರಣದ ಘಟನೆಯ ಸಾರಾಂಶ",
                r"\bThe incident is logged in the intelligence ledger and is open for investigation\b": "ಈ ಘಟನೆಯನ್ನು ಗುಪ್ತಚರ ಖಾತೆ ಪುಸ್ತಕದಲ್ಲಿ ದಾಖಲಿಸಲಾಗಿದೆ ಮತ್ತು ತನಿಖೆಗೆ ಮುಕ್ತವಾಗಿದೆ",
                r"\bAge\b": "ವಯಸ್ಸು",
                r"\byears old\b": "ವರ್ಷಗಳು",
                r"\bContact Number\b": "ಸಂಪರ್ಕ ಸಂಖ್ಯೆ",
                r"\bNot Registered\b": "ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿಲ್ಲ",
                r"\bSurveillance Clear\b": "ಕಣ್ಗಾವಲು ತೆರವುಗೊಳಿಸಲಾಗಿದೆ",
                r"\bWarrant Status\b": "ವಾರಂಟ್ ಸ್ಥಿತಿ",
                r"\bThe suspect profile is indexed in the criminal link matrix\b": "ಶಂಕಿತ ವ್ಯಕ್ತಿಯ ಪ್ರೊಫೈಲ್ ಅನ್ನು ಕ್ರಿಮಿನಲ್ ಲಿಂಕ್ ಮ್ಯಾಟ್ರಿಕ್ಸ್‌ನಲ್ಲಿ ಸೂಚ್ಯಂಕ ಮಾಡಲಾಗಿದೆ",
                r"\bLicense Plate\b": "ಪರವಾನಗಿ ಸಂಖ್ಯೆ",
                r"\bMake & Model\b": "ತಯಾರಿಕೆ ಮತ್ತು ಮಾದರಿ",
                r"\bOwner on Record\b": "ದಾಖಲೆಯಲ್ಲಿನ ಮಾಲೀಕರು",
                r"\bThis vehicle is indexed in the automated license plate scanner system\b": "ಈ ವಾಹನವನ್ನು ಸ್ವಯಂಚಾಲಿತ ಪರವಾನಗಿ ಸಂಖ್ಯೆ ಸ್ಕ್ಯಾನರ್ ವ್ಯವಸ್ಥೆಯಲ್ಲಿ ಸೂಚ್ಯಂಕ ಮಾಡಲಾಗಿದೆ",
                r"\bAssigned Severity Rating\b": "ನಿಯೋಜಿಸಲಾದ ಗಂಭೀರತೆಯ ರೇಟಿಂಗ್",
                r"\bTotal Active Incidents\b": "ಒಟ್ಟು ಸಕ್ರಿಯ ಘಟನೆಗಳು",
                r"\bThis category belongs to the high-priority surveillance ledger\b": "ಈ ವರ್ಗವು ಹೆಚ್ಚಿನ ಆದ್ಯತೆಯ ಕಣ್ಗಾವಲು ಪುಸ್ತಕಕ್ಕೆ ಸೇರಿದೆ",
                r"\bNode Entities Count\b": "ನೋಡ್ ಎಂಟಿಟಿಗಳ ಸಂಖ್ಯೆ",
                r"\bRelationship Linkages Count\b": "ಸಂಬಂಧಗಳ ಸಂಪರ್ಕಗಳ ಸಂಖ್ಯೆ",
                
                # Single term updates
                r"\bUnder Investigation\b": "ತನಿಖೆಯಲ್ಲಿದೆ",
                r"\bActive\b": "ಸಕ್ರಿಯ",
                r"\bClosed\b": "ಮುಚ್ಚಲಾಗಿದೆ",
                r"\bDraft\b": "ಕರಡು",
                r"\bOpen\b": "ತೆರೆದಿದೆ",
                r"\bHigh\b": "ಹೆಚ್ಚು",
                r"\bMedium\b": "ಮಧ್ಯಮ",
                r"\bLow\b": "ಕಡಿಮೆ",
                r"\bCritical\b": "ನಿರ್ಣಾಯಕ",
                r"\bWarrant\b": "ವಾರಂಟ್",
            }
            
            for en_regex, kn_replacement in phrases_map.items():
                translated = re.sub(en_regex, kn_replacement, translated, flags=re.IGNORECASE)
                
            return translated

        return text
