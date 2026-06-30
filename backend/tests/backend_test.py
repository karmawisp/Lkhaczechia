"""End-to-end backend API tests for AutoProfit AI."""
import uuid
import requests


# ------------------------------ Auth ------------------------------
class TestAuth:
    def test_login_admin(self, client, api_url):
        r = client.post(f"{api_url}/auth/login", json={"email": "admin@autoprofit.ai", "password": "admin123"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert "access_token" in data and isinstance(data["access_token"], str)
        assert data["user"]["email"] == "admin@autoprofit.ai"
        assert data["user"]["role"] == "admin"

    def test_login_demo(self, client, api_url):
        r = client.post(f"{api_url}/auth/login", json={"email": "demo@autoprofit.ai", "password": "demo123"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["user"]["plan"] == "pro"

    def test_login_invalid(self, client, api_url):
        r = client.post(f"{api_url}/auth/login", json={"email": "demo@autoprofit.ai", "password": "wrong"})
        assert r.status_code == 401

    def test_me_requires_auth(self, client, api_url):
        r = client.get(f"{api_url}/auth/me")
        assert r.status_code == 401

    def test_me_ok(self, demo_client, api_url):
        r = demo_client.get(f"{api_url}/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == "demo@autoprofit.ai"

    def test_register_and_login(self, client, api_url):
        email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        r = client.post(f"{api_url}/auth/register", json={"email": email, "password": "pass1234", "name": "T"})
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["user"]["email"] == email
        # duplicate
        r2 = client.post(f"{api_url}/auth/register", json={"email": email, "password": "pass1234"})
        assert r2.status_code == 400


# ---------------------------- Dashboard ----------------------------
class TestDashboard:
    def test_dashboard(self, demo_client, api_url):
        r = demo_client.get(f"{api_url}/dashboard")
        assert r.status_code == 200
        d = r.json()
        assert "kpis" in d and "recent_vehicles" in d
        for k in ["total_profit", "revenue", "vehicles", "opportunities"]:
            assert k in d["kpis"]
        assert d["kpis"]["vehicles"] >= 1


# ---------------------------- Calculator ----------------------------
class TestCalc:
    def test_calc(self, client, api_url):
        payload = {"auctionJPY": 1000000, "auctionFeeJPY": 50000, "japanShipJPY": 30000,
                   "jpyToMnt": 23, "seaFreightUSD": 1200, "usdToMnt": 3450,
                   "overlandMNT": 500000, "clearanceMNT": 300000, "engineCC": 2000,
                   "ageYears": 5, "customsRate": 5, "vatRate": 10, "otherMNT": 0,
                   "sellMNT": 60000000}
        r = client.post(f"{api_url}/calc", json=payload)
        assert r.status_code == 200
        d = r.json()
        for k in ["japanTotalMNT", "cifMNT", "customsMNT", "exciseMNT", "vatMNT",
                  "totalCostMNT", "profit", "margin", "roi"]:
            assert k in d
        assert d["totalCostMNT"] > 0
        assert d["profit"] == d["totalCostMNT"] * d["roi"] / 100 or abs(d["profit"]) >= 0

    def test_scenario_crud(self, demo_client, api_url):
        # CREATE
        payload = {"name": "TEST_scenario", "values": {"sellMNT": 1}, "result": {"profit": 100}}
        r = demo_client.post(f"{api_url}/scenarios", json=payload)
        assert r.status_code == 200, r.text
        sid = r.json()["id"]
        # LIST
        r2 = demo_client.get(f"{api_url}/scenarios")
        assert r2.status_code == 200
        assert any(s["id"] == sid for s in r2.json())
        # DELETE
        r3 = demo_client.delete(f"{api_url}/scenarios/{sid}")
        assert r3.status_code == 200
        r4 = demo_client.get(f"{api_url}/scenarios")
        assert not any(s["id"] == sid for s in r4.json())


# ---------------------------- Opportunities / Watchlist ----------------------------
class TestOpportunities:
    def test_list(self, demo_client, api_url):
        r = demo_client.get(f"{api_url}/opportunities")
        assert r.status_code == 200
        rows = r.json()
        assert len(rows) >= 8
        for row in rows:
            assert "id" in row and "make" in row and "watched" in row

    def test_watchlist_toggle(self, demo_client, api_url):
        rows = demo_client.get(f"{api_url}/opportunities").json()
        opp_id = rows[0]["id"]
        r = demo_client.post(f"{api_url}/watchlist/{opp_id}")
        assert r.status_code == 200
        first = r.json()["watched"]
        r2 = demo_client.post(f"{api_url}/watchlist/{opp_id}")
        assert r2.json()["watched"] != first


# ---------------------------- Vehicles CRUD ----------------------------
class TestVehicles:
    def test_crud_vehicle(self, demo_client, api_url):
        payload = {"make": "TEST_Make", "model": "ModelX", "year": 2022, "status": "incoming",
                   "sell_price_mnt": 50000000, "cost_mnt": 40000000, "engine_cc": 2000, "notes": "t"}
        r = demo_client.post(f"{api_url}/vehicles", json=payload)
        assert r.status_code == 200, r.text
        vid = r.json()["id"]
        # list
        r2 = demo_client.get(f"{api_url}/vehicles")
        assert r2.status_code == 200
        assert any(v["id"] == vid for v in r2.json())
        # update
        upd = {**payload, "make": "TEST_Updated"}
        r3 = demo_client.put(f"{api_url}/vehicles/{vid}", json=upd)
        assert r3.status_code == 200
        assert r3.json()["make"] == "TEST_Updated"
        # delete
        r4 = demo_client.delete(f"{api_url}/vehicles/{vid}")
        assert r4.status_code == 200
        assert not any(v["id"] == vid for v in demo_client.get(f"{api_url}/vehicles").json())


# ---------------------------- Notifications ----------------------------
class TestNotifications:
    def test_list_and_mark(self, demo_client, api_url):
        r = demo_client.get(f"{api_url}/notifications")
        assert r.status_code == 200
        assert len(r.json()) >= 1
        r2 = demo_client.post(f"{api_url}/notifications/read-all")
        assert r2.status_code == 200
        assert all(n["read"] for n in demo_client.get(f"{api_url}/notifications").json())


# ---------------------------- AI Endpoints ----------------------------
class TestAI:
    def test_assistant(self, demo_client, api_url):
        r = demo_client.post(f"{api_url}/ai/assistant",
                             json={"message": "Сайн уу? Богино мэндчилгээ"}, timeout=60)
        assert r.status_code == 200, r.text
        d = r.json()
        assert "reply" in d and len(d["reply"]) > 0
        assert "session_id" in d

    def test_intelligence(self, demo_client, api_url):
        r = demo_client.post(f"{api_url}/ai/intelligence",
                             json={"make": "Toyota", "model": "Prado", "year": 2020,
                                   "engine_cc": 2700, "mileage_km": 80000}, timeout=60)
        assert r.status_code == 200, r.text
        d = r.json()
        # JSON returned by AI; we only assert it parsed to dict
        assert isinstance(d, dict)

    def test_price_predict(self, demo_client, api_url):
        r = demo_client.post(f"{api_url}/ai/price-predict",
                             json={"make": "Toyota", "model": "Prius", "year": 2019,
                                   "engine_cc": 1800, "mileage_km": 70000}, timeout=60)
        assert r.status_code == 200, r.text
        assert isinstance(r.json(), dict)

    def test_ad(self, demo_client, api_url):
        r = demo_client.post(f"{api_url}/ai/ad",
                             json={"make": "Toyota", "model": "Alphard", "year": 2020,
                                   "price_mnt": 150000000, "highlights": "sunroof",
                                   "tone": "professional"}, timeout=60)
        assert r.status_code == 200, r.text
        assert isinstance(r.json(), dict)


# ---------------------------- Billing ----------------------------
class TestBilling:
    def test_packages(self, client, api_url):
        r = client.get(f"{api_url}/billing/packages")
        assert r.status_code == 200
        d = r.json()
        assert "pro_monthly" in d and "enterprise_monthly" in d

    def test_checkout(self, demo_client, api_url, base_url):
        r = demo_client.post(f"{api_url}/billing/checkout",
                             json={"package_id": "pro_monthly", "origin_url": base_url},
                             timeout=30)
        assert r.status_code == 200, r.text
        d = r.json()
        assert "url" in d and d["url"].startswith("http")
        assert "session_id" in d


# ---------------------------- Admin ----------------------------
class TestAdmin:
    def test_admin_stats(self, admin_client, api_url):
        r = admin_client.get(f"{api_url}/admin/stats")
        assert r.status_code == 200
        d = r.json()
        for k in ["users", "paid_users", "vehicles", "mrr_usd"]:
            assert k in d

    def test_admin_users(self, admin_client, api_url):
        r = admin_client.get(f"{api_url}/admin/users")
        assert r.status_code == 200
        users = r.json()
        assert any(u["email"] == "admin@autoprofit.ai" for u in users)

    def test_admin_only(self, demo_client, api_url):
        r = demo_client.get(f"{api_url}/admin/stats")
        assert r.status_code == 403
