"""
DDR Report Generation System - Backend
FastAPI + PyMuPDF + Google Gemini

"""

import os, json, base64, uuid, logging
from pathlib import Path

from dotenv import load_dotenv          # loads .env file
import fitz                             # PyMuPDF
import google.generativeai as genai
import aiofiles
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

# Load .env file 
load_dotenv()                          

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise RuntimeError(
        "\n\n❌  GEMINI_API_KEY is not set!\n"
        "    1. Copy .env.example  →  .env\n"
        "    2. Open .env and paste your Gemini API key\n"
        "    3. Restart the server\n"
    )

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger(__name__)
log.info(f"✅ Gemini API key loaded (...{GEMINI_API_KEY[-6:]})")

#App Setup
app = FastAPI(title="DDR Report Generator", version="2.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

UPLOAD_DIR  = Path("uploads")
EXTRACT_DIR = Path("extracted")
UPLOAD_DIR.mkdir(exist_ok=True)
EXTRACT_DIR.mkdir(exist_ok=True)

app.mount("/images", StaticFiles(directory=str(EXTRACT_DIR)), name="images")

# System Prompt 
SYSTEM_PROMPT = """You are a senior building diagnostics engineer specializing in Detailed Diagnostic Reports (DDR).

You receive two documents:
1. Inspection Report - site observations, impacted areas (negative & positive sides), checklist findings
2. Thermal Images Report - thermal camera pages with temperature data (hotspot, coldspot, emissivity)

Your task: Generate a complete, professional DDR by:
- Extracting and combining information from BOTH documents
- Cross-referencing thermal anomalies (cold spots) with visual dampness observations
- Avoiding duplicate points
- Handling missing or conflicting data explicitly

IMPORTANT RULES:
- NEVER invent facts not in the documents
- If info conflicts, flag it in additionalNotes
- If info is missing, write "Not Available"
- Use plain, client-friendly language (no unnecessary jargon)
- Your system must work on ANY similar inspection + thermal report

Return ONLY a valid JSON object with this exact structure:

{
  "propertyDetails": {
    "propertyType": "",
    "floors": "",
    "inspectionDate": "",
    "inspectedBy": "",
    "overallScore": "",
    "flatNumber": "",
    "previousAudit": "",
    "previousRepair": ""
  },
  "executiveSummary": "2-3 sentence plain-English overview of findings",
  "issueSummary": [
    {
      "id": "1",
      "impactedArea": "Negative side description",
      "exposedArea": "Positive side / root source description",
      "severity": "Critical|High|Moderate|Low"
    }
  ],
  "areaWiseObservations": [
    {
      "area": "Room/Area name",
      "negativeObservations": ["Observation 1", "Observation 2"],
      "positiveObservations": ["Source issue 1"],
      "thermalData": {
        "imageRef": "e.g. RB02380X (page 1)",
        "hotspot": "28.8 C",
        "coldspot": "23.4 C",
        "emissivity": "0.94",
        "interpretation": "Plain English: what the temperature difference means"
      },
      "inspectionPhotoPages": [11, 12],
      "thermalPageNums": [1, 2],
      "severity": "Critical|High|Moderate|Low"
    }
  ],
  "probableRootCauses": [
    {
      "cause": "Root cause title",
      "affectedAreas": ["Area 1", "Area 2"],
      "explanation": "Why this is the probable cause in plain English"
    }
  ],
  "severityAssessment": {
    "overall": "Critical|High|Moderate|Low",
    "reasoning": "Why this overall severity was assigned",
    "breakdown": [
      { "item": "Issue name", "severity": "Moderate", "reasoning": "Brief reason" }
    ]
  },
  "recommendedActions": [
    {
      "priority": "Immediate|Short-term|Long-term",
      "action": "What to do",
      "area": "Where",
      "details": "How to do it in plain language"
    }
  ],
  "checklistFindings": {
    "wcChecklist": {
      "leakageDuring": "",
      "concealedPlumbing": "",
      "nahaniTrapDamage": "",
      "gapsInTileJoints": "",
      "loosePlumbingJoints": "",
      "tileCondition": ""
    },
    "externalWallChecklist": {
      "leakageDuring": "",
      "concealedPlumbing": "",
      "wcBathBalconyLeakage": "",
      "cracksOnExternalSurface": "",
      "externalPipesCondition": "",
      "algaeFungusMoss": "",
      "rccCondition": ""
    }
  },
  "additionalNotes": ["Note 1"],
  "missingOrUnclearInfo": ["Item - Not Available"]
}"""

# Gemini client — key passed explicitly 
genai.configure(api_key=GEMINI_API_KEY)
client = genai.GenerativeModel(
    "gemini-2.5-flash",
    system_instruction=SYSTEM_PROMPT
)


# PDF Extraction

def extract_pdf(pdf_path: str, sid: str, label: str, skip_embedded: bool = False) -> dict:
    doc = fitz.open(pdf_path)
    out_dir = EXTRACT_DIR / sid
    out_dir.mkdir(exist_ok=True)

    pages, all_images, rendered = [], [], []

    for pnum in range(len(doc)):
        page = doc[pnum]
        text = page.get_text("text").strip()

        page_imgs = []
        
        # Only extract embedded images if the flag is false
        if not skip_embedded:
            for idx, img in enumerate(page.get_images(full=True)):
                xref = img[0]
                try:
                    raw   = doc.extract_image(xref)
                    ext   = raw["ext"]
                    fname = f"{label}_p{pnum+1}_img{idx+1}.{ext}"
                    fpath = out_dir / fname
                    fpath.write_bytes(raw["image"])
                    b64   = base64.b64encode(raw["image"]).decode()
                    mime  = "image/jpeg" if ext in ("jpg", "jpeg") else f"image/{ext}"
                    entry = {
                        "filename": fname,
                        "url":      f"/images/{sid}/{fname}",
                        "page":     pnum + 1,
                        "base64":   b64,
                        "mime":     mime
                    }
                    page_imgs.append(entry)
                    all_images.append(entry)
                except Exception as e:
                    log.warning(f"img extract p{pnum+1} img{idx}: {e}")

       
        mat   = fitz.Matrix(0.75, 0.75)
        pix   = page.get_pixmap(matrix=mat)
        rname = f"{label}_render_p{pnum+1}.png"
        rpath = out_dir / rname
        pix.save(str(rpath))
        rb64  = base64.b64encode(rpath.read_bytes()).decode()
        rendered.append({
            "page":     pnum + 1,
            "filename": rname,
            "url":      f"/images/{sid}/{rname}",
            "base64":   rb64,
            "mime":     "image/png"
        })

        pages.append({"page": pnum + 1, "text": text, "images": page_imgs})

    doc.close()
    log.info(f"[{label}] {len(pages)} pages | {len(all_images)} images | {len(rendered)} renders")
    return {
        "pages":        pages,
        "images":       all_images,
        "rendered":     rendered,
        "total_pages":  len(pages),
        "total_images": len(all_images)
    }


def full_text(pages: list) -> str:
    return "\n\n".join(
        f"=== PAGE {p['page']} ===\n{p['text']}"
        for p in pages if p["text"]
    )


#  Gemini API Call
def build_parts(insp: dict, therm: dict) -> list:
    parts = []

    
    parts.append(
        f"DOCUMENT 1 - INSPECTION REPORT\n"
        f"Pages: {insp['total_pages']} | Images: {insp['total_images']}\n\n"
        f"{full_text(insp['pages'])}\n\n{'='*60}\n"
    )

    for r in insp["rendered"][:10]:
        parts.append({
            "inline_data": {
                "mime_type": r["mime"],
                "data":      r["base64"]
            }
        })

  
    parts.append(
        f"\nDOCUMENT 2 - THERMAL IMAGES REPORT\n"
        f"Pages: {therm['total_pages']} | Each page: thermal image + visual photo + temperature data\n\n"
        f"{full_text(therm['pages'])}\n\n{'='*60}\n"
    )

    
    for r in therm["rendered"]:
        parts.append({
            "inline_data": {
                "mime_type": r["mime"],
                "data":      r["base64"]
            }
        })

    parts.append(
        "Generate the complete DDR JSON. "
        "Cross-reference thermal cold spots with dampness observations. "
        "Map thermal page numbers to inspection areas. "
        "Fill inspectionPhotoPages and thermalPageNums with relevant page numbers. "
        "Return ONLY the JSON object."
    )

    return parts


async def call_gemini(insp: dict, therm: dict) -> dict:
    parts = build_parts(insp, therm)
    log.info("Calling Gemini 2.5 Flash...")

    response = client.generate_content(
        parts,
        generation_config=genai.types.GenerationConfig(
            temperature=0.4, 
            response_mime_type="application/json"   
        )
    )

    if response.candidates:
        finish_reason = response.candidates[0].finish_reason
        log.info(f"Model finish reason: {finish_reason}")
        
 
    if response.usage_metadata:
        in_toks = response.usage_metadata.prompt_token_count
        out_toks = response.usage_metadata.candidates_token_count
        log.info(f"Token Usage -> IN: {in_toks} | OUT: {out_toks}")

    raw = response.text
    log.info(f"Gemini response: {len(raw)} chars")
    
    
    clean_json = raw.strip()
    if clean_json.startswith("```json"):
        clean_json = clean_json[7:]
    elif clean_json.startswith("```"):
        clean_json = clean_json[3:]
    
    if clean_json.endswith("```"):
        clean_json = clean_json[:-3]
        
    clean_json = clean_json.strip()
        
    try:
        return json.loads(clean_json, strict=False)
    except json.JSONDecodeError as e:
        log.error(f"JSON Parse Error: {e}")
        error_file = Path("uploads/failed_ai_response.json")
        error_file.write_text(clean_json, encoding="utf-8")
        log.warning(f"Saved broken AI response to {error_file} for debugging.")
        raise e


#  Image Map 

def build_image_map(sid: str, insp: dict, therm: dict) -> dict:
    imap = {"inspection_pages": {}, "thermal_pages": {}}
    for r in insp.get("rendered", []):
        imap["inspection_pages"][f"page_{r['page']}"] = r["url"]
    for r in therm.get("rendered", []):
        imap["thermal_pages"][f"page_{r['page']}"] = r["url"]
    return imap


#  Endpoints 
@app.get("/health")
def health():
    return {"status": "ok", "model": "gemini-2.5-flash"}


@app.post("/api/generate-ddr")
async def generate_ddr(
    inspection_report: UploadFile = File(...),
    thermal_report:    UploadFile = File(...)
):
    """
    Main endpoint.
    Accepts 2 PDFs → extracts text + images → calls Gemini → returns DDR JSON + image map.
    """
    sid        = str(uuid.uuid4())[:8]
    insp_path  = UPLOAD_DIR / f"{sid}_insp.pdf"
    therm_path = UPLOAD_DIR / f"{sid}_therm.pdf"

    try:
        async with aiofiles.open(insp_path, "wb") as f:
            await f.write(await inspection_report.read())
        async with aiofiles.open(therm_path, "wb") as f:
            await f.write(await thermal_report.read())
        log.info(f"[{sid}] files saved")

       
        insp_data  = extract_pdf(str(insp_path),  sid, "insp", skip_embedded=True)
        therm_data = extract_pdf(str(therm_path), sid, "therm", skip_embedded=True) 
        
        image_map  = build_image_map(sid, insp_data, therm_data)
        ddr        = await call_gemini(insp_data, therm_data)

        return JSONResponse({
            "success":    True,
            "session_id": sid,
            "ddr":        ddr,
            "image_map":  image_map,
            "stats": {
                "inspection_pages":  insp_data["total_pages"],
                "inspection_images": insp_data["total_images"],
                "thermal_pages":     therm_data["total_pages"],
                "thermal_images":    therm_data["total_images"]
            }
        })

    except json.JSONDecodeError as e:
        raise HTTPException(500, f"Failed to parse AI response as JSON: {e}")
    except Exception as e:
        log.exception("Unhandled error")
        raise HTTPException(500, str(e))
    finally:
        for p in [insp_path, therm_path]:
            if p.exists():
                p.unlink()