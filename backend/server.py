import os
import uuid
import base64
import secrets
import logging
import bcrypt
import jwt
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import Optional, List

from dotenv import load_dotenv
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
from pydantic import BaseModel, EmailStr, Field

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionRequest, CheckoutStatusResponse,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("autoprofit")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")
STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY")
AI_MODEL = ("gemini", "gemini-3-flash-preview")

app = FastAPI(title="AutoProfit AI")
api = APIRouter(prefix="/api")


# ----------------------------- Auth helpers -----------------------------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def create_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email,
               "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def public_user(u: dict) -> dict:
    return {"id": str(u["_id"]), "email": u["email"], "name": u.get("name", ""),
            "role": u.get("role", "user"), "plan": u.get("plan", "free"),
            "created_at": u.get("created_at")}


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        ah = request.headers.get("Authorization", "")
        if ah.startswith("Bearer "):
            token = ah[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return user


# ----------------------------- AI helpers -----------------------------
def make_chat(session_id: str, system: str) -> LlmChat:
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=session_id, system_message=system)
    chat.with_model(*AI_MODEL)
    return chat


async def ai_text(session_id: str, system: str, prompt: str) -> str:
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=503, detail="AI тохируулагдаагүй байна")
    try:
        chat = make_chat(session_id, system)
        resp = await chat.send_message(UserMessage(text=prompt))
        return resp if isinstance(resp, str) else str(resp)
    except Exception as e:
        logger.exception("ai_text failed")
        raise HTTPException(status_code=502, detail=f"AI алдаа: {e}")


async def ai_json(session_id: str, system: str, prompt: str) -> dict:
    import json
    raw = await ai_text(session_id, system + " Always respond with a single valid JSON object only, no markdown.", prompt)
    try:
        return json.loads(raw)
    except Exception:
        import re
        m = re.search(r"\{[\s\S]*\}", raw)
        if m:
            try:
                return json.loads(m.group(0))
            except Exception:
                pass
        return {"error": "parse_failed", "raw": raw[:500]}


# ----------------------------- Models -----------------------------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = ""


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class CalcInput(BaseModel):
    auctionJPY: float = 0
    auctionFeeJPY: float = 0
    japanShipJPY: float = 0
    jpyToMnt: float = 23
    seaFreightUSD: float = 0
    usdToMnt: float = 3450
    overlandMNT: float = 0
    clearanceMNT: float = 0
    engineCC: float = 2000
    ageYears: float = 5
    customsRate: float = 5
    vatRate: float = 10
    otherMNT: float = 0
    sellMNT: float = 0


class ScenarioIn(BaseModel):
    name: str
    values: dict
    result: dict


class VehicleIn(BaseModel):
    make: str
    model: str
    year: int
    status: str = "incoming"
    sell_price_mnt: float = 0
    cost_mnt: float = 0
    engine_cc: int = 0
    notes: str = ""


class AssistantIn(BaseModel):
    session_id: Optional[str] = None
    message: str


class IntelIn(BaseModel):
    make: str
    model: str
    year: int
    engine_cc: int = 0
    mileage_km: int = 0


class PriceIn(BaseModel):
    make: str
    model: str
    year: int
    engine_cc: int = 0
    mileage_km: int = 0
    grade: str = ""


class AdIn(BaseModel):
    make: str
    model: str
    year: int
    price_mnt: float = 0
    highlights: str = ""
    tone: str = "professional"


class CheckoutIn(BaseModel):
    package_id: str
    origin_url: str


# ----------------------------- Calc logic -----------------------------
def excise_per_cc(age: float) -> int:
    if age <= 3:
        return 650
    if age <= 6:
        return 1300
    if age <= 9:
        return 2600
    return 5200


def calculate(v: CalcInput) -> dict:
    japan = (v.auctionJPY + v.auctionFeeJPY + v.japanShipJPY) * v.jpyToMnt
    sea = v.seaFreightUSD * v.usdToMnt
    cif = japan + sea
    customs = cif * v.customsRate / 100
    excise = v.engineCC * excise_per_cc(v.ageYears)
    vat = (cif + customs + excise) * v.vatRate / 100
    total = cif + customs + excise + vat + v.overlandMNT + v.clearanceMNT + v.otherMNT
    profit = v.sellMNT - total
    margin = (profit / v.sellMNT * 100) if v.sellMNT > 0 else 0
    roi = (profit / total * 100) if total > 0 else 0
    return {"japanTotalMNT": japan, "seaFreightMNT": sea, "cifMNT": cif,
            "customsMNT": customs, "exciseMNT": excise, "vatMNT": vat,
            "totalCostMNT": total, "profit": profit, "margin": margin, "roi": roi}


# ----------------------------- Auth routes -----------------------------
@api.post("/auth/register")
async def register(body: RegisterIn, response: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Энэ имэйл бүртгэлтэй байна")
    doc = {"email": email, "password_hash": hash_password(body.password),
           "name": body.name or email.split("@")[0], "role": "user", "plan": "free",
           "created_at": datetime.now(timezone.utc).isoformat()}
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id
    token = create_token(str(res.inserted_id), email)
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    return {"user": public_user(doc), "access_token": token}


@api.post("/auth/login")
async def login(body: LoginIn, response: Response):
    email = body.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Имэйл эсвэл нууц үг буруу")
    token = create_token(str(user["_id"]), email)
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    return {"user": public_user(user), "access_token": token}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)


# ----------------------------- Calculator -----------------------------
@api.post("/calc")
async def calc(body: CalcInput):
    return calculate(body)


@api.get("/scenarios")
async def list_scenarios(user: dict = Depends(get_current_user)):
    rows = await db.scenarios.find({"user_id": str(user["_id"])}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return rows


@api.post("/scenarios")
async def save_scenario(body: ScenarioIn, user: dict = Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), "user_id": str(user["_id"]), "name": body.name,
           "values": body.values, "result": body.result,
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.scenarios.insert_one(dict(doc))
    doc.pop("_id", None)
    return doc


@api.delete("/scenarios/{sid}")
async def del_scenario(sid: str, user: dict = Depends(get_current_user)):
    await db.scenarios.delete_one({"id": sid, "user_id": str(user["_id"])})
    return {"ok": True}


# ----------------------------- Opportunities / Auctions -----------------------------
@api.get("/opportunities")
async def opportunities(user: dict = Depends(get_current_user)):
    rows = await db.opportunities.find({}, {"_id": 0}).to_list(200)
    wl = await db.watchlist.find({"user_id": str(user["_id"])}, {"_id": 0, "opp_id": 1}).to_list(500)
    watched = {w["opp_id"] for w in wl}
    for r in rows:
        r["watched"] = r["id"] in watched
    return rows


@api.post("/watchlist/{opp_id}")
async def toggle_watch(opp_id: str, user: dict = Depends(get_current_user)):
    uid = str(user["_id"])
    existing = await db.watchlist.find_one({"user_id": uid, "opp_id": opp_id})
    if existing:
        await db.watchlist.delete_one({"user_id": uid, "opp_id": opp_id})
        return {"watched": False}
    await db.watchlist.insert_one({"user_id": uid, "opp_id": opp_id,
                                   "created_at": datetime.now(timezone.utc).isoformat()})
    return {"watched": True}


# ----------------------------- Vehicles -----------------------------
@api.get("/vehicles")
async def list_vehicles(user: dict = Depends(get_current_user)):
    return await db.vehicles.find({"user_id": str(user["_id"])}, {"_id": 0}).sort("created_at", -1).to_list(200)


@api.post("/vehicles")
async def create_vehicle(body: VehicleIn, user: dict = Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), "user_id": str(user["_id"]), **body.model_dump(),
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.vehicles.insert_one(dict(doc))
    doc.pop("_id", None)
    return doc


@api.put("/vehicles/{vid}")
async def update_vehicle(vid: str, body: VehicleIn, user: dict = Depends(get_current_user)):
    await db.vehicles.update_one({"id": vid, "user_id": str(user["_id"])}, {"$set": body.model_dump()})
    return await db.vehicles.find_one({"id": vid}, {"_id": 0})


@api.delete("/vehicles/{vid}")
async def delete_vehicle(vid: str, user: dict = Depends(get_current_user)):
    await db.vehicles.delete_one({"id": vid, "user_id": str(user["_id"])})
    return {"ok": True}


# ----------------------------- Dashboard -----------------------------
@api.get("/dashboard")
async def dashboard(user: dict = Depends(get_current_user)):
    uid = str(user["_id"])
    vehicles = await db.vehicles.find({"user_id": uid}, {"_id": 0}).to_list(500)
    sold = [v for v in vehicles if v.get("status") == "sold"]
    listed = [v for v in vehicles if v.get("status") == "listed"]
    incoming = [v for v in vehicles if v.get("status") == "incoming"]
    total_profit = sum((v.get("sell_price_mnt", 0) - v.get("cost_mnt", 0)) for v in sold)
    revenue = sum(v.get("sell_price_mnt", 0) for v in sold)
    watch = await db.watchlist.count_documents({"user_id": uid})
    unread = await db.notifications.count_documents({"user_id": uid, "read": False})
    opp_count = await db.opportunities.count_documents({})
    return {
        "kpis": {"total_profit": total_profit, "revenue": revenue,
                 "vehicles": len(vehicles), "sold": len(sold), "listed": len(listed),
                 "incoming": len(incoming), "watch": watch, "unread": unread,
                 "opportunities": opp_count},
        "recent_vehicles": vehicles[:6],
    }


# ----------------------------- Notifications -----------------------------
@api.get("/notifications")
async def notifications(user: dict = Depends(get_current_user)):
    return await db.notifications.find({"user_id": str(user["_id"])}, {"_id": 0}).sort("created_at", -1).to_list(100)


@api.post("/notifications/read-all")
async def read_all(user: dict = Depends(get_current_user)):
    await db.notifications.update_many({"user_id": str(user["_id"])}, {"$set": {"read": True}})
    return {"ok": True}


# ----------------------------- AI: Assistant -----------------------------
ASSISTANT_SYS = (
    "Чи бол AutoProfit AI — Японоос Монгол руу машин импортлох трейдерүүдэд зориулсан "
    "мэргэжлийн туслах. Аукцион үнэ, тээвэр, гааль, онцгой албан татвар, НӨАТ, ашиг, маржин, "
    "ROI талаар тодорхой, тоон үндэслэлтэй зөвлөгөө өг. Монгол хэлээр, товч бөгөөд бодитойгоор хариул."
)


@api.post("/ai/assistant")
async def assistant(body: AssistantIn, user: dict = Depends(get_current_user)):
    uid = str(user["_id"])
    session_id = body.session_id or str(uuid.uuid4())
    history = await db.ai_messages.find(
        {"session_id": session_id, "user_id": uid}, {"_id": 0}).sort("ts", 1).to_list(40)
    transcript = "\n".join([f"{m['role']}: {m['content']}" for m in history[-10:]])
    prompt = (transcript + "\n" if transcript else "") + f"user: {body.message}"
    now = datetime.now(timezone.utc).isoformat()
    await db.ai_messages.insert_one({"session_id": session_id, "user_id": uid,
                                     "role": "user", "content": body.message, "ts": now})
    reply = await ai_text(session_id, ASSISTANT_SYS, prompt)
    await db.ai_messages.insert_one({"session_id": session_id, "user_id": uid,
                                     "role": "assistant", "content": reply,
                                     "ts": datetime.now(timezone.utc).isoformat()})
    return {"session_id": session_id, "reply": reply}


@api.get("/ai/assistant/{session_id}")
async def assistant_history(session_id: str, user: dict = Depends(get_current_user)):
    return await db.ai_messages.find(
        {"session_id": session_id, "user_id": str(user["_id"])}, {"_id": 0}).sort("ts", 1).to_list(200)


# ----------------------------- AI: Vehicle Intelligence -----------------------------
@api.post("/ai/intelligence")
async def intelligence(body: IntelIn, user: dict = Depends(get_current_user)):
    sys = "You are an automotive market analyst for the Japan->Mongolia import trade."
    prompt = (
        f"Analyze this vehicle for import resale in Mongolia: {body.year} {body.make} {body.model}, "
        f"engine {body.engine_cc}cc, mileage {body.mileage_km}km. "
        "Return JSON with keys: summary_mn (string, 2-3 sentences in Mongolian), "
        "reliability_score (0-100 int), demand_score (0-100 int), "
        "pros (array of 3 short Mongolian strings), cons (array of 3 short Mongolian strings), "
        "common_issues (array of 3 Mongolian strings), recommended (boolean)."
    )
    return await ai_json(f"intel-{user['_id']}", sys, prompt)


# ----------------------------- AI: Price Prediction -----------------------------
@api.post("/ai/price-predict")
async def price_predict(body: PriceIn, user: dict = Depends(get_current_user)):
    sys = "You are a pricing analyst for used Japanese cars resold in Mongolia. Prices in MNT (Mongolian tugrik)."
    prompt = (
        f"Predict the Mongolian resale market price for: {body.year} {body.make} {body.model}, "
        f"{body.engine_cc}cc, {body.mileage_km}km, grade {body.grade or 'unknown'}. "
        "Return JSON with keys: low_mnt (int), mid_mnt (int), high_mnt (int), "
        "confidence (0-100 int), rationale_mn (Mongolian string 2 sentences), "
        "demand_trend (one of: rising, stable, falling)."
    )
    return await ai_json(f"price-{user['_id']}", sys, prompt)


# ----------------------------- AI: Ad Generator -----------------------------
@api.post("/ai/ad")
async def ad_generator(body: AdIn, user: dict = Depends(get_current_user)):
    sys = "You are a Mongolian car marketplace copywriter. Write compelling listings in Mongolian."
    prompt = (
        f"Write a {body.tone} car sale advertisement in Mongolian for a {body.year} {body.make} {body.model}, "
        f"price {int(body.price_mnt):,}₮. Highlights: {body.highlights}. "
        "Return JSON with keys: title (catchy Mongolian string), body (Mongolian ad text ~120 words), "
        "hashtags (array of 5 Mongolian/English hashtags)."
    )
    return await ai_json(f"ad-{user['_id']}", sys, prompt)


# ----------------------------- Billing / Stripe -----------------------------
PACKAGES = {
    "pro_monthly": {"amount": 49.0, "currency": "usd", "plan": "pro", "label": "Pro · сар"},
    "enterprise_monthly": {"amount": 199.0, "currency": "usd", "plan": "enterprise", "label": "Enterprise · сар"},
}


@api.get("/billing/packages")
async def billing_packages():
    return PACKAGES


@api.post("/billing/checkout")
async def billing_checkout(body: CheckoutIn, request: Request, user: dict = Depends(get_current_user)):
    pkg = PACKAGES.get(body.package_id)
    if not pkg:
        raise HTTPException(status_code=400, detail="Invalid package")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    origin = body.origin_url.rstrip("/")
    success_url = f"{origin}/billing?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/billing"
    req = CheckoutSessionRequest(
        amount=pkg["amount"], currency=pkg["currency"],
        success_url=success_url, cancel_url=cancel_url,
        metadata={"user_id": str(user["_id"]), "package_id": body.package_id, "plan": pkg["plan"]},
    )
    session = await stripe.create_checkout_session(req)
    await db.payment_transactions.insert_one({
        "session_id": session.session_id, "user_id": str(user["_id"]),
        "package_id": body.package_id, "amount": pkg["amount"], "currency": pkg["currency"],
        "plan": pkg["plan"], "payment_status": "initiated", "status": "open",
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"url": session.url, "session_id": session.session_id}


async def _apply_paid(txn: dict):
    if txn.get("payment_status") == "paid":
        return
    await db.payment_transactions.update_one(
        {"session_id": txn["session_id"]},
        {"$set": {"payment_status": "paid", "status": "complete"}})
    await db.users.update_one({"_id": ObjectId(txn["user_id"])},
                              {"$set": {"plan": txn["plan"]}})


@api.get("/billing/status/{session_id}")
async def billing_status(session_id: str, request: Request, user: dict = Depends(get_current_user)):
    txn = await db.payment_transactions.find_one({"session_id": session_id})
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    host_url = str(request.base_url)
    stripe = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=f"{host_url}api/webhook/stripe")
    status: CheckoutStatusResponse = await stripe.get_checkout_status(session_id)
    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {"$set": {"payment_status": status.payment_status, "status": status.status}})
    if status.payment_status == "paid":
        await _apply_paid(txn)
    return {"payment_status": status.payment_status, "status": status.status, "plan": txn["plan"]}


@api.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get("Stripe-Signature")
    stripe = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=str(request.base_url) + "api/webhook/stripe")
    try:
        evt = await stripe.handle_webhook(body, sig)
    except Exception as e:
        logger.error(f"webhook error: {e}")
        return {"received": False}
    if evt.payment_status == "paid":
        txn = await db.payment_transactions.find_one({"session_id": evt.session_id})
        if txn:
            await _apply_paid(txn)
    return {"received": True}


# ----------------------------- Admin -----------------------------
@api.get("/admin/stats")
async def admin_stats(admin: dict = Depends(require_admin)):
    users = await db.users.count_documents({})
    paid = await db.users.count_documents({"plan": {"$ne": "free"}})
    vehicles = await db.vehicles.count_documents({})
    revenue = await db.payment_transactions.aggregate([
        {"$match": {"payment_status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}]).to_list(1)
    return {"users": users, "paid_users": paid, "vehicles": vehicles,
            "mrr_usd": (revenue[0]["total"] if revenue else 0)}


@api.get("/admin/users")
async def admin_users(admin: dict = Depends(require_admin)):
    users = await db.users.find({}, {"password_hash": 0}).sort("created_at", -1).to_list(500)
    return [public_user(u) for u in users]


class OppIn(BaseModel):
    make: str
    model: str
    auction_jpy: float = 0
    cost_mnt: float = 0
    sell_mnt: float = 0
    profit_mnt: float = 0
    margin: float = 0
    hot: bool = False
    source: str = ""


@api.post("/admin/opportunities")
async def admin_add_opp(body: OppIn, admin: dict = Depends(require_admin)):
    doc = {"id": str(uuid.uuid4()), **body.model_dump()}
    await db.opportunities.insert_one(dict(doc))
    doc.pop("_id", None)
    return doc


@api.delete("/admin/opportunities/{opp_id}")
async def admin_del_opp(opp_id: str, admin: dict = Depends(require_admin)):
    await db.opportunities.delete_one({"id": opp_id})
    await db.watchlist.delete_many({"opp_id": opp_id})
    return {"ok": True}


# ----------------------------- AI: Inspector (Auction sheet OCR / Vision) -----------------------------
INSPECT_SYS = (
    "You are an expert Japanese car-auction sheet inspector. You read auction sheets, "
    "vehicle photos and documents, then extract structured data for Mongolian importers."
)


@api.post("/ai/inspect")
async def inspect(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=503, detail="AI тохируулагдаагүй байна")
    raw = await file.read()
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Зураг хэт том байна (8MB max)")
    b64 = base64.b64encode(raw).decode()
    prompt = (
        "Analyze this car auction sheet / vehicle image. Extract data and return a single JSON object only "
        "(no markdown) with keys: make (string), model (string), year (int), engine_cc (int, 0 if unknown), "
        "mileage_km (int, 0 if unknown), grade (string e.g. '4.5' or '' if none), "
        "equipment (array of up to 6 short Mongolian strings), "
        "damage_notes (Mongolian string describing condition/damage), "
        "auction_estimate_jpy (int best-guess auction price in JPY, 0 if unknown), "
        "summary_mn (Mongolian 2-sentence assessment). If the image is not a car/auction sheet, "
        "set make='' and summary_mn explaining what was seen."
    )
    try:
        chat = make_chat(f"inspect-{user['_id']}-{uuid.uuid4()}", INSPECT_SYS)
        resp = await chat.send_message(UserMessage(text=prompt, file_contents=[ImageContent(image_base64=b64)]))
        text = resp if isinstance(resp, str) else str(resp)
    except Exception as e:
        logger.exception("inspect failed")
        raise HTTPException(status_code=502, detail=f"AI алдаа: {e}")
    import json, re
    try:
        return json.loads(text)
    except Exception:
        m = re.search(r"\{[\s\S]*\}", text)
        if m:
            try:
                return json.loads(m.group(0))
            except Exception:
                pass
        return {"error": "parse_failed", "raw": text[:500]}


# ----------------------------- AI: Document AI (Invoice / B/L / Customs / Export) -----------------------------
DOC_SYS = (
    "You are an expert trade-document analyst for Japanese vehicle exports to Mongolia. "
    "You read invoices, Bills of Lading (B/L), customs declarations and export certificates."
)

DOC_LABELS = {
    "invoice": "Commercial Invoice",
    "bill_of_lading": "Bill of Lading (B/L)",
    "customs": "Customs Declaration",
    "export_certificate": "Export Certificate",
    "other": "Trade Document",
}


@api.post("/ai/document")
async def ai_document(file: UploadFile = File(...), doc_type: str = "other",
                      user: dict = Depends(get_current_user)):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=503, detail="AI тохируулагдаагүй байна")
    raw = await file.read()
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Файл хэт том байна (8MB max)")
    b64 = base64.b64encode(raw).decode()
    label = DOC_LABELS.get(doc_type, DOC_LABELS["other"])
    prompt = (
        f"This is a {label}. Read it and return a single JSON object only (no markdown) with keys: "
        "doc_type (string), parties (array of {role, name}), reference_no (string), "
        "dates (array of {label, value}), amounts (array of {label, value, currency}), "
        "vehicle (object with make, model, year, vin, chassis if present else empty strings), "
        "key_fields (object of any other important field:value pairs), "
        "summary_mn (Mongolian 2-3 sentence summary of the document and any risks/notes). "
        "Use empty strings/arrays when a field is absent."
    )
    try:
        chat = make_chat(f"doc-{user['_id']}-{uuid.uuid4()}", DOC_SYS)
        resp = await chat.send_message(UserMessage(text=prompt, file_contents=[ImageContent(image_base64=b64)]))
        text = resp if isinstance(resp, str) else str(resp)
    except Exception as e:
        logger.exception("document parse failed")
        raise HTTPException(status_code=502, detail=f"AI алдаа: {e}")
    import json, re
    parsed = None
    try:
        parsed = json.loads(text)
    except Exception:
        mm = re.search(r"\{[\s\S]*\}", text)
        if mm:
            try:
                parsed = json.loads(mm.group(0))
            except Exception:
                parsed = None
    if parsed is None:
        return {"error": "parse_failed", "raw": text[:500]}
    rec = {"id": str(uuid.uuid4()), "user_id": str(user["_id"]), "doc_type": doc_type,
           "filename": file.filename, "data": parsed,
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.documents.insert_one(dict(rec))
    rec.pop("_id", None)
    return rec


@api.get("/documents")
async def list_documents(user: dict = Depends(get_current_user)):
    return await db.documents.find({"user_id": str(user["_id"])}, {"_id": 0}).sort("created_at", -1).to_list(100)


@api.delete("/documents/{doc_id}")
async def delete_document(doc_id: str, user: dict = Depends(get_current_user)):
    await db.documents.delete_one({"id": doc_id, "user_id": str(user["_id"])})
    return {"ok": True}


# ----------------------------- Dealer CRM (customers / leads) -----------------------------
class CustomerIn(BaseModel):
    name: str
    phone: str = ""
    email: str = ""
    stage: str = "lead"  # lead | contacted | negotiating | won | lost
    interest: str = ""
    budget_mnt: float = 0
    notes: str = ""


@api.get("/customers")
async def list_customers(user: dict = Depends(get_current_user)):
    return await db.customers.find({"user_id": str(user["_id"])}, {"_id": 0}).sort("created_at", -1).to_list(500)


@api.post("/customers")
async def create_customer(body: CustomerIn, user: dict = Depends(get_current_user)):
    doc = {"id": str(uuid.uuid4()), "user_id": str(user["_id"]), **body.model_dump(),
           "created_at": datetime.now(timezone.utc).isoformat()}
    await db.customers.insert_one(dict(doc))
    doc.pop("_id", None)
    return doc


@api.put("/customers/{cid}")
async def update_customer(cid: str, body: CustomerIn, user: dict = Depends(get_current_user)):
    await db.customers.update_one({"id": cid, "user_id": str(user["_id"])}, {"$set": body.model_dump()})
    return await db.customers.find_one({"id": cid}, {"_id": 0})


@api.delete("/customers/{cid}")
async def delete_customer(cid: str, user: dict = Depends(get_current_user)):
    await db.customers.delete_one({"id": cid, "user_id": str(user["_id"])})
    return {"ok": True}


app.include_router(api)
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=False,
    allow_methods=["*"], allow_headers=["*"],
)


# ----------------------------- Seed -----------------------------
SEED_OPPS = [
    {"make": "Toyota", "model": "Prado TX 2020", "auction_jpy": 3400000, "cost_mnt": 118000000, "sell_mnt": 145000000, "profit_mnt": 27000000, "margin": 18.6, "hot": True, "source": "USS Tokyo"},
    {"make": "Toyota", "model": "Alphard SC 2021", "auction_jpy": 3900000, "cost_mnt": 132000000, "sell_mnt": 162000000, "profit_mnt": 30000000, "margin": 18.5, "hot": True, "source": "HAA Osaka"},
    {"make": "Lexus", "model": "RX450h F-Sport 2019", "auction_jpy": 4200000, "cost_mnt": 142000000, "sell_mnt": 168000000, "profit_mnt": 26000000, "margin": 15.5, "hot": False, "source": "USS Nagoya"},
    {"make": "Toyota", "model": "Land Cruiser 300 2021", "auction_jpy": 8500000, "cost_mnt": 358000000, "sell_mnt": 412000000, "profit_mnt": 54000000, "margin": 13.1, "hot": True, "source": "USS Tokyo"},
    {"make": "Honda", "model": "Fit Hybrid 2019", "auction_jpy": 520000, "cost_mnt": 28500000, "sell_mnt": 36800000, "profit_mnt": 8300000, "margin": 22.6, "hot": True, "source": "TAA Yokohama"},
    {"make": "Mazda", "model": "CX-5 XD 2020", "auction_jpy": 1750000, "cost_mnt": 64500000, "sell_mnt": 78000000, "profit_mnt": 13500000, "margin": 17.3, "hot": False, "source": "USS Osaka"},
    {"make": "Toyota", "model": "Prius α 2019", "auction_jpy": 980000, "cost_mnt": 41500000, "sell_mnt": 52000000, "profit_mnt": 10500000, "margin": 20.2, "hot": False, "source": "USS Tokyo"},
    {"make": "Subaru", "model": "Forester X 2020", "auction_jpy": 1980000, "cost_mnt": 72000000, "sell_mnt": 85000000, "profit_mnt": 13000000, "margin": 15.3, "hot": False, "source": "JU Tokyo"},
]

SEED_VEHICLES = [
    {"make": "Toyota", "model": "Prado TX", "year": 2019, "status": "sold", "sell_price_mnt": 145000000, "cost_mnt": 126500000, "engine_cc": 2700},
    {"make": "Toyota", "model": "Alphard SC", "year": 2020, "status": "sold", "sell_price_mnt": 158000000, "cost_mnt": 136700000, "engine_cc": 2500},
    {"make": "Lexus", "model": "RX450h", "year": 2019, "status": "listed", "sell_price_mnt": 168000000, "cost_mnt": 142000000, "engine_cc": 3500},
    {"make": "Toyota", "model": "Land Cruiser 300", "year": 2021, "status": "incoming", "sell_price_mnt": 412000000, "cost_mnt": 358000000, "engine_cc": 3500},
    {"make": "Honda", "model": "Fit Hybrid", "year": 2018, "status": "sold", "sell_price_mnt": 38500000, "cost_mnt": 32700000, "engine_cc": 1300},
]

SEED_NOTIFS = [
    {"title": "Шинэ боломж", "body": "Prado TX 2020 — +18.6% margin (USS Tokyo)", "type": "opportunity"},
    {"title": "Үнэ буурлаа", "body": "Lexus RX450h 2019 -1.2% (¥3,950,000)", "type": "price-drop"},
    {"title": "Аукцион дуусаж байна", "body": "USS Tokyo · 2 цаг үлдсэн — 38 лот", "type": "auction-ending"},
    {"title": "Машин ирлээ", "body": "Toyota Alphard SC 2020 Улаанбаатарт хүрлээ", "type": "shipping"},
]


async def seed_user_data(uid: str):
    if await db.vehicles.count_documents({"user_id": uid}) == 0:
        now = datetime.now(timezone.utc).isoformat()
        await db.vehicles.insert_many([{"id": str(uuid.uuid4()), "user_id": uid, "notes": "",
                                        "created_at": now, **v} for v in SEED_VEHICLES])
    if await db.notifications.count_documents({"user_id": uid}) == 0:
        now = datetime.now(timezone.utc)
        await db.notifications.insert_many([{"id": str(uuid.uuid4()), "user_id": uid, "read": i > 1,
                                             "created_at": (now - timedelta(hours=i)).isoformat(), **n}
                                            for i, n in enumerate(SEED_NOTIFS)])
    if await db.customers.count_documents({"user_id": uid}) == 0:
        now = datetime.now(timezone.utc).isoformat()
        seed_customers = [
            {"name": "Батбаяр", "phone": "9911-2233", "email": "", "stage": "negotiating", "interest": "Toyota Alphard 2020", "budget_mnt": 160000000, "notes": "Сар дотор авна"},
            {"name": "Энхтуяа", "phone": "8800-4455", "email": "", "stage": "won", "interest": "Lexus RX450h", "budget_mnt": 170000000, "notes": "Худалдсан"},
            {"name": "Ганзориг", "phone": "9090-7766", "email": "", "stage": "lead", "interest": "Prius α", "budget_mnt": 55000000, "notes": ""},
        ]
        await db.customers.insert_many([{"id": str(uuid.uuid4()), "user_id": uid, "created_at": now, **c} for c in seed_customers])


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    # seed admin
    admin_email = os.environ["ADMIN_EMAIL"].lower()
    admin = await db.users.find_one({"email": admin_email})
    if not admin:
        res = await db.users.insert_one({"email": admin_email, "name": "Admin",
                                         "password_hash": hash_password(os.environ["ADMIN_PASSWORD"]),
                                         "role": "admin", "plan": "enterprise",
                                         "created_at": datetime.now(timezone.utc).isoformat()})
        admin = {"_id": res.inserted_id}
    elif not verify_password(os.environ["ADMIN_PASSWORD"], admin["password_hash"]):
        await db.users.update_one({"email": admin_email},
                                  {"$set": {"password_hash": hash_password(os.environ["ADMIN_PASSWORD"])}})
    # seed demo user
    demo_email = os.environ["DEMO_EMAIL"].lower()
    demo = await db.users.find_one({"email": demo_email})
    if not demo:
        res = await db.users.insert_one({"email": demo_email, "name": "Demo Trader",
                                         "password_hash": hash_password(os.environ["DEMO_PASSWORD"]),
                                         "role": "user", "plan": "pro",
                                         "created_at": datetime.now(timezone.utc).isoformat()})
        demo = {"_id": res.inserted_id}
    # seed opportunities (global)
    if await db.opportunities.count_documents({}) == 0:
        await db.opportunities.insert_many([{"id": str(uuid.uuid4()), **o} for o in SEED_OPPS])
    # seed per-user demo data
    await seed_user_data(str(admin["_id"]))
    await seed_user_data(str(demo["_id"]))
    logger.info("startup seed complete")


@app.on_event("shutdown")
async def shutdown():
    client.close()
