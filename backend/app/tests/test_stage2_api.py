import os
import unittest
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.tests.test_config import TEST_DB_PATH  # noqa: E402

from app.main import app  # noqa: E402


class Stage2ApiTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.client.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.client.__exit__(None, None, None)

    def login(self, email: str) -> str:
        response = self.client.post("/api/v1/auth/demo-login", json={"email": email})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["access_token"]

    def auth_headers(self, email: str) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.login(email)}"}

    def test_end_to_end_task_flow(self):
        staff_headers = self.auth_headers("staff@university.local")
        admin_headers = self.auth_headers("admin@university.local")
        student_headers = self.auth_headers("student@university.local")

        create_response = self.client.post(
            "/api/v1/tasks",
            headers=staff_headers,
            json={
                "title": "Собрать реестр цифровых инициатив факультета",
                "description": "Нужно собрать, структурировать и проверить список студенческих цифровых инициатив для внутренней базы.",
                "category": "analytics",
                "required_skills": ["python", "sql"],
                "acceptance_criteria": "CSV и краткая аналитическая записка.",
                "points_reward": 90,
                "deadline_at": (datetime.now(timezone.utc) + timedelta(days=3)).isoformat(),
            },
        )
        self.assertEqual(create_response.status_code, 200, create_response.text)
        task_id = create_response.json()["id"]
        self.assertEqual(create_response.json()["status"], "draft")

        moderation_response = self.client.post(
            f"/api/v1/tasks/{task_id}/submit-for-moderation",
            headers=staff_headers,
        )
        self.assertEqual(moderation_response.status_code, 200, moderation_response.text)
        self.assertEqual(moderation_response.json()["status"], "pending_moderation")

        approve_response = self.client.post(
            f"/api/v1/admin/tasks/{task_id}/approve",
            headers=admin_headers,
        )
        self.assertEqual(approve_response.status_code, 200, approve_response.text)
        self.assertEqual(approve_response.json()["status"], "published")

        application_response = self.client.post(
            f"/api/v1/tasks/{task_id}/applications",
            headers=student_headers,
            json={"cover_letter": "Есть опыт аналитики и работы с табличными данными."},
        )
        self.assertEqual(application_response.status_code, 200, application_response.text)
        application_id = application_response.json()["id"]

        select_response = self.client.post(
            f"/api/v1/tasks/applications/{application_id}/select",
            headers=staff_headers,
        )
        self.assertEqual(select_response.status_code, 200, select_response.text)
        self.assertEqual(select_response.json()["status"], "in_progress")

        submission_response = self.client.post(
            f"/api/v1/tasks/{task_id}/submissions",
            headers=student_headers,
            json={"content_text": "Готовый CSV приложен в репозитории задачи."},
        )
        self.assertEqual(submission_response.status_code, 200, submission_response.text)
        submission_id = submission_response.json()["id"]

        accept_response = self.client.post(
            f"/api/v1/tasks/submissions/{submission_id}/accept",
            headers=staff_headers,
            json={"comment": "Результат принят, данные корректны.", "score": 5},
        )
        self.assertEqual(accept_response.status_code, 200, accept_response.text)
        self.assertEqual(accept_response.json()["status"], "completed")

        profile_response = self.client.get("/api/v1/profiles/me", headers=student_headers)
        self.assertEqual(profile_response.status_code, 200, profile_response.text)
        self.assertGreaterEqual(profile_response.json()["points_total"], 210)

        leaderboard_response = self.client.get("/api/v1/leaderboard", headers=student_headers)
        self.assertEqual(leaderboard_response.status_code, 200, leaderboard_response.text)
        self.assertGreaterEqual(len(leaderboard_response.json()), 1)

        recommendations_response = self.client.get(
            f"/api/v1/tasks/{task_id}/recommendations/students",
            headers=staff_headers,
        )
        self.assertEqual(recommendations_response.status_code, 200, recommendations_response.text)
        self.assertGreaterEqual(len(recommendations_response.json()), 1)


if __name__ == "__main__":
    unittest.main()
