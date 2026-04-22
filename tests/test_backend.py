"""
tests/test_backend.py
=====================
InsiderShield — Unit tests for backend API endpoints
Run: pytest tests/
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

import pytest
from app import app


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


# ── Auth tests ────────────────────────────────────────────────────────────────

class TestAuth:
    def test_valid_user_login(self, client):
        r = client.post("/api/login", json={"username": "user", "password": "user123", "role": "user"})
        assert r.status_code == 200
        data = r.get_json()
        assert data["ok"] is True
        assert data["role"] == "user"

    def test_valid_admin_login(self, client):
        r = client.post("/api/login", json={"username": "admin", "password": "admin123", "role": "admin"})
        assert r.status_code == 200
        data = r.get_json()
        assert data["ok"] is True
        assert data["role"] == "admin"

    def test_invalid_credentials(self, client):
        r = client.post("/api/login", json={"username": "hacker", "password": "wrong", "role": "user"})
        assert r.status_code == 401
        assert r.get_json()["ok"] is False

    def test_wrong_password(self, client):
        r = client.post("/api/login", json={"username": "user", "password": "badpass", "role": "user"})
        assert r.status_code == 401


# ── User tests ────────────────────────────────────────────────────────────────

class TestUsers:
    def test_get_all_users(self, client):
        r = client.get("/api/users")
        assert r.status_code == 200
        users = r.get_json()
        assert isinstance(users, list)
        assert len(users) >= 1

    def test_get_single_user(self, client):
        r = client.get("/api/users/1")
        assert r.status_code == 200
        u = r.get_json()
        assert u["id"] == 1
        assert "name" in u
        assert "risk" in u

    def test_get_nonexistent_user(self, client):
        r = client.get("/api/users/9999")
        assert r.status_code == 404

    def test_flag_user(self, client):
        r = client.post("/api/users/4/flag")
        assert r.status_code == 200
        data = r.get_json()
        assert data["ok"] is True
        assert data["status"] in ("flagged", "active")

    def test_user_has_required_fields(self, client):
        r = client.get("/api/users")
        users = r.get_json()
        for u in users:
            for field in ("id", "name", "dept", "risk", "incidents", "status"):
                assert field in u, f"Missing field: {field}"

    def test_risk_score_in_range(self, client):
        r = client.get("/api/users")
        users = r.get_json()
        for u in users:
            assert 0 <= u["risk"] <= 100, f"Risk out of range for {u['name']}: {u['risk']}"


# ── Threat tests ──────────────────────────────────────────────────────────────

class TestThreats:
    def test_get_all_threats(self, client):
        r = client.get("/api/threats")
        assert r.status_code == 200
        threats = r.get_json()
        assert isinstance(threats, list)

    def test_filter_by_severity(self, client):
        r = client.get("/api/threats?sev=high")
        threats = r.get_json()
        assert all(t["sev"] == "high" for t in threats)

    def test_filter_by_dept(self, client):
        r = client.get("/api/threats?dept=Engineering")
        threats = r.get_json()
        assert all(t["dept"] == "Engineering" for t in threats)

    def test_filter_by_user(self, client):
        r = client.get("/api/threats?user_id=1")
        threats = r.get_json()
        assert all(t["user_id"] == 1 for t in threats)

    def test_threat_has_required_fields(self, client):
        r = client.get("/api/threats")
        threats = r.get_json()
        for t in threats:
            for field in ("id", "user", "dept", "type", "sev", "model", "status"):
                assert field in t, f"Missing field: {field}"

    def test_severity_values_valid(self, client):
        r = client.get("/api/threats")
        threats = r.get_json()
        valid = {"high", "med", "low"}
        for t in threats:
            assert t["sev"] in valid, f"Invalid severity: {t['sev']}"

    def test_resolve_threat(self, client):
        # Get a threat ID first
        r = client.get("/api/threats")
        threats = r.get_json()
        assert len(threats) > 0
        tid = threats[0]["id"]
        r2 = client.post(f"/api/threats/{tid}/resolve")
        assert r2.status_code == 200
        assert r2.get_json()["ok"] is True

    def test_resolve_nonexistent_threat(self, client):
        r = client.post("/api/threats/nonexistent-id/resolve")
        assert r.status_code == 404


# ── Stats / ML tests ──────────────────────────────────────────────────────────

class TestStats:
    def test_org_stats(self, client):
        r = client.get("/api/stats/org")
        assert r.status_code == 200
        d = r.get_json()
        for key in ("total_users", "avg_risk", "total_incidents", "flagged_users"):
            assert key in d

    def test_risk_by_hour(self, client):
        r = client.get("/api/stats/risk_by_hour")
        assert r.status_code == 200
        d = r.get_json()
        assert "labels" in d and "values" in d
        assert len(d["labels"]) == len(d["values"])

    def test_dept_incidents(self, client):
        r = client.get("/api/stats/dept_incidents")
        assert r.status_code == 200
        d = r.get_json()
        assert isinstance(d, list)
        for item in d:
            assert "dept" in item and "incidents" in item

    def test_ml_models(self, client):
        r = client.get("/api/ml/models")
        assert r.status_code == 200
        models = r.get_json()
        assert isinstance(models, list)
        for m in models:
            assert "name" in m and "accuracy" in m
            assert 0 <= m["accuracy"] <= 100

    def test_live_event(self, client):
        r = client.get("/api/threats/live")
        assert r.status_code == 200
        ev = r.get_json()
        for field in ("type", "path", "sev", "ts", "id"):
            assert field in ev

    def test_health_check(self, client):
        r = client.get("/api/health")
        assert r.status_code == 200
        assert r.get_json()["status"] == "ok"
