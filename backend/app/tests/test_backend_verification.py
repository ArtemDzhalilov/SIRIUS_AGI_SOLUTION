import os
import unittest
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.tests.test_config import TEST_DB_PATH  # noqa: E402

from app.main import app  # noqa: E402


class BackendVerificationTestCase(unittest.TestCase):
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

    def create_task_as_staff(self, title_suffix: str = "default") -> tuple[str, dict[str, str]]:
        staff_headers = self.auth_headers("staff@university.local")
        create_response = self.client.post(
            "/api/v1/tasks",
            headers=staff_headers,
            json={
                "title": f"Тестовая задача для backend verification {title_suffix}",
                "description": "Достаточно длинное описание задачи для backend verification и проверки сценариев.",
                "category": "analytics",
                "required_skills": ["python", "sql"],
                "acceptance_criteria": "Документ и таблица",
                "points_reward": 80,
                "deadline_at": (datetime.now(timezone.utc) + timedelta(days=3)).isoformat(),
            },
        )
        self.assertEqual(create_response.status_code, 200, create_response.text)
        return create_response.json()["id"], staff_headers

    def test_rbac_student_cannot_create_task(self):
        student_headers = self.auth_headers("student@university.local")
        response = self.client.post(
            "/api/v1/tasks",
            headers=student_headers,
            json={
                "title": "Студент пытается создать задачу",
                "description": "Это описание специально длинное, чтобы пройти pydantic, но роль всё равно должна быть заблокирована.",
                "category": "analytics",
                "required_skills": ["python"],
                "acceptance_criteria": "Ничего",
                "points_reward": 50,
                "deadline_at": (datetime.now(timezone.utc) + timedelta(days=3)).isoformat(),
            },
        )
        self.assertEqual(response.status_code, 403, response.text)

    def test_rbac_staff_cannot_approve_moderation(self):
        task_id, staff_headers = self.create_task_as_staff("moderation-rbac")
        submit_response = self.client.post(
            f"/api/v1/tasks/{task_id}/submit-for-moderation",
            headers=staff_headers,
        )
        self.assertEqual(submit_response.status_code, 200, submit_response.text)

        approve_response = self.client.post(
            f"/api/v1/admin/tasks/{task_id}/approve",
            headers=staff_headers,
        )
        self.assertEqual(approve_response.status_code, 403, approve_response.text)

    def test_duplicate_application_is_blocked(self):
        task_id, staff_headers = self.create_task_as_staff("duplicate-application")
        admin_headers = self.auth_headers("admin@university.local")
        student_headers = self.auth_headers("student@university.local")

        self.client.post(f"/api/v1/tasks/{task_id}/submit-for-moderation", headers=staff_headers)
        self.client.post(f"/api/v1/admin/tasks/{task_id}/approve", headers=admin_headers)

        first_response = self.client.post(
            f"/api/v1/tasks/{task_id}/applications",
            headers=student_headers,
            json={"cover_letter": "Первый корректный отклик студента на задачу."},
        )
        self.assertEqual(first_response.status_code, 200, first_response.text)

        duplicate_response = self.client.post(
            f"/api/v1/tasks/{task_id}/applications",
            headers=student_headers,
            json={"cover_letter": "Повторная подача должна быть запрещена."},
        )
        self.assertEqual(duplicate_response.status_code, 400, duplicate_response.text)

    def test_only_selected_student_can_submit(self):
        task_id, staff_headers = self.create_task_as_staff("submit-rbac")
        admin_headers = self.auth_headers("admin@university.local")
        student_headers = self.auth_headers("student@university.local")

        self.client.post(f"/api/v1/tasks/{task_id}/submit-for-moderation", headers=staff_headers)
        self.client.post(f"/api/v1/admin/tasks/{task_id}/approve", headers=admin_headers)

        response = self.client.post(
            f"/api/v1/tasks/{task_id}/submissions",
            headers=student_headers,
            json={"content_text": "Попытка отправить submission без выбора исполнителя."},
        )
        self.assertEqual(response.status_code, 403, response.text)

    def test_revision_flow_returns_task_to_revision_requested(self):
        task_id, staff_headers = self.create_task_as_staff("revision-flow")
        admin_headers = self.auth_headers("admin@university.local")
        student_headers = self.auth_headers("student@university.local")

        self.client.post(f"/api/v1/tasks/{task_id}/submit-for-moderation", headers=staff_headers)
        self.client.post(f"/api/v1/admin/tasks/{task_id}/approve", headers=admin_headers)
        application = self.client.post(
            f"/api/v1/tasks/{task_id}/applications",
            headers=student_headers,
            json={"cover_letter": "Студент подходит под задачу и готов выполнить её."},
        )
        application_id = application.json()["id"]
        self.client.post(f"/api/v1/tasks/applications/{application_id}/select", headers=staff_headers)
        submission = self.client.post(
            f"/api/v1/tasks/{task_id}/submissions",
            headers=student_headers,
            json={"content_text": "Первая версия результата работы."},
        )
        submission_id = submission.json()["id"]

        revision_response = self.client.post(
            f"/api/v1/tasks/submissions/{submission_id}/request-revision",
            headers=staff_headers,
            json={"comment": "Нужно доработать структуру документа.", "score": 3},
        )
        self.assertEqual(revision_response.status_code, 200, revision_response.text)
        self.assertEqual(revision_response.json()["status"], "revision_requested")

    def test_profile_and_recommendations_are_available_after_flow(self):
        staff_headers = self.auth_headers("staff@university.local")
        admin_headers = self.auth_headers("admin@university.local")
        student_headers = self.auth_headers("student@university.local")

        create_response = self.client.post(
            "/api/v1/tasks",
            headers=staff_headers,
            json={
                "title": "Сквозная проверка рекомендаций и профиля",
                "description": "Эта задача нужна для проверки начисления баллов, leaderboard и рекомендаций в verification suite.",
                "category": "analytics",
                "required_skills": ["python", "sql"],
                "acceptance_criteria": "Финальная аналитическая записка",
                "points_reward": 95,
                "deadline_at": (datetime.now(timezone.utc) + timedelta(days=3)).isoformat(),
            },
        )
        task_id = create_response.json()["id"]
        self.client.post(f"/api/v1/tasks/{task_id}/submit-for-moderation", headers=staff_headers)
        self.client.post(f"/api/v1/admin/tasks/{task_id}/approve", headers=admin_headers)
        application = self.client.post(
            f"/api/v1/tasks/{task_id}/applications",
            headers=student_headers,
            json={"cover_letter": "Могу закрыть задачу быстро и качественно."},
        )
        application_id = application.json()["id"]
        self.client.post(f"/api/v1/tasks/applications/{application_id}/select", headers=staff_headers)
        submission = self.client.post(
            f"/api/v1/tasks/{task_id}/submissions",
            headers=student_headers,
            json={"content_text": "Финальный результат для verification suite."},
        )
        submission_id = submission.json()["id"]
        self.client.post(
            f"/api/v1/tasks/submissions/{submission_id}/accept",
            headers=staff_headers,
            json={"comment": "Принято без замечаний.", "score": 5},
        )

        profile_response = self.client.get("/api/v1/profiles/me", headers=student_headers)
        leaderboard_response = self.client.get("/api/v1/leaderboard", headers=student_headers)
        recommendations_response = self.client.get("/api/v1/recommendations/tasks", headers=student_headers)

        self.assertEqual(profile_response.status_code, 200, profile_response.text)
        self.assertEqual(leaderboard_response.status_code, 200, leaderboard_response.text)
        self.assertEqual(recommendations_response.status_code, 200, recommendations_response.text)
        self.assertGreaterEqual(profile_response.json()["points_total"], 215)
        self.assertGreaterEqual(len(leaderboard_response.json()), 1)
        self.assertGreaterEqual(len(recommendations_response.json()), 1)


if __name__ == "__main__":
    unittest.main()
