from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.db.models.entities import (
    Achievement,
    AchievementThresholdType,
    Application,
    ApplicationStatus,
    Message,
    ModerationCase,
    ModerationCaseStatus,
    ModerationCaseType,
    PointsTransaction,
    PointsTransactionType,
    Review,
    StudentProfile,
    Submission,
    Task,
    TaskStatus,
    User,
    UserRole,
)
from app.services.profile_metrics import recalculate_student_profile


def seed_database(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    now = datetime.now(timezone.utc)

    student = User(
        id="0f2ba295-65df-458f-8a3f-83b5e1e3b515",
        email="student@university.local",
        full_name="Demo Student",
        role=UserRole.STUDENT.value,
    )
    analyst_student = User(
        email="student2@university.local",
        full_name="Analyst Student",
        role=UserRole.STUDENT.value,
    )
    content_student = User(
        email="student3@university.local",
        full_name="Content Student",
        role=UserRole.STUDENT.value,
    )
    research_student = User(
        email="student4@university.local",
        full_name="Research Student",
        role=UserRole.STUDENT.value,
    )
    staff = User(
        id="22a8777e-860f-4538-9722-dda15b4656ec",
        email="staff@university.local",
        full_name="Demo Staff",
        role=UserRole.STAFF.value,
    )
    coordinator = User(
        email="coordinator@university.local",
        full_name="Program Coordinator",
        role=UserRole.STAFF.value,
    )
    admin = User(
        id="7a7ea707-4f5d-4e5a-a45e-fbf55f16fe09",
        email="admin@university.local",
        full_name="Demo Admin",
        role=UserRole.ADMIN.value,
    )
    db.add_all([student, analyst_student, content_student, research_student, staff, coordinator, admin])
    db.flush()

    db.add_all(
        [
            StudentProfile(
                user_id=student.id,
                bio="Делаю аналитику, презентации и быстрые MVP для кампусных инициатив.",
                skills=["python", "figma", "analytics", "presentation"],
                resume_url="https://portfolio.local/demo-student",
            ),
            StudentProfile(
                user_id=analyst_student.id,
                bio="Люблю чистить данные и собирать отчеты для команд.",
                skills=["python", "sql", "pandas", "dashboards"],
                resume_url="https://portfolio.local/analyst",
            ),
            StudentProfile(
                user_id=content_student.id,
                bio="Пишу тексты, лендинги и коммуникации для студенческих событий.",
                skills=["copywriting", "editing", "notion", "social-media"],
                resume_url="https://portfolio.local/content",
            ),
            StudentProfile(
                user_id=research_student.id,
                bio="Собираю реестры, исследую кейсы и структурирую источники.",
                skills=["research", "sql", "interviews", "documentation"],
                resume_url="https://portfolio.local/research",
            ),
        ]
    )

    db.add_all(
        [
            Achievement(
                code="first_steps",
                title="Первые шаги",
                description="Завершить первую задачу.",
                threshold_type=AchievementThresholdType.TASKS_COMPLETED.value,
                threshold_value=1,
            ),
            Achievement(
                code="hundred_points",
                title="100 баллов",
                description="Набрать первые 100 баллов.",
                threshold_type=AchievementThresholdType.POINTS.value,
                threshold_value=100,
            ),
            Achievement(
                code="consistent_helper",
                title="Надежный исполнитель",
                description="Закрыть 3 задачи и удержать высокий рейтинг.",
                threshold_type=AchievementThresholdType.TASKS_COMPLETED.value,
                threshold_value=3,
            ),
            Achievement(
                code="rating_hero",
                title="Рейтинг 90+",
                description="Поднять рейтинг до 90 и выше.",
                threshold_type=AchievementThresholdType.RATING_SCORE.value,
                threshold_value=90,
            ),
            Achievement(
                code="points_surge",
                title="200 баллов",
                description="Преодолеть рубеж в 200 баллов.",
                threshold_type=AchievementThresholdType.POINTS.value,
                threshold_value=200,
            ),
        ]
    )
    db.flush()

    open_design = Task(
        title="Подготовить инфографику для дня открытых дверей",
        description="Нужно собрать и оформить материалы для презентации факультета и сделать набор визуалов для соцсетей и экранов кампуса.",
        category="design",
        required_skills=["figma", "presentation"],
        acceptance_criteria="Готовый набор слайдов, 3 баннера и краткий style note.",
        points_reward=80,
        deadline_at=now + timedelta(days=5),
        status=TaskStatus.PUBLISHED.value,
        created_by=staff.id,
    )
    open_analytics = Task(
        title="Собрать дашборд по участию студентов в мероприятиях",
        description="Нужно нормализовать выгрузки по университетским событиям и показать динамику участия по факультетам.",
        category="analytics",
        required_skills=["python", "sql", "dashboards"],
        acceptance_criteria="CSV, notebook и 3 ключевых вывода для команды деканата.",
        points_reward=130,
        deadline_at=now + timedelta(days=6),
        status=TaskStatus.PUBLISHED.value,
        created_by=coordinator.id,
    )
    in_selection = Task(
        title="Подготовить пакет welcome-материалов для первокурсников",
        description="Нужно собрать структуру welcome pack, вычитать тексты и подготовить материалы для адаптационной рассылки.",
        category="content",
        required_skills=["editing", "copywriting", "notion"],
        acceptance_criteria="Папка с материалами, итоговый текст и чек-лист рассылки.",
        points_reward=95,
        deadline_at=now + timedelta(days=4),
        status=TaskStatus.IN_SELECTION.value,
        created_by=staff.id,
    )
    in_progress = Task(
        title="Оформить страницу университетского хакатона",
        description="Нужно собрать контент, структуру и визуальный каркас лендинга хакатона.",
        category="events",
        required_skills=["copywriting", "editing", "social-media"],
        acceptance_criteria="Структура страницы, тексты блоков и список визуальных референсов.",
        points_reward=110,
        deadline_at=now + timedelta(days=3),
        status=TaskStatus.IN_PROGRESS.value,
        created_by=coordinator.id,
        selected_executor_id=content_student.id,
    )
    revision_requested = Task(
        title="Подготовить реестр научных кружков для сайта",
        description="Нужно собрать проверенный список научных кружков, сверить контакты и оформить данные для публикации на сайте.",
        category="research",
        required_skills=["research", "documentation", "sql"],
        acceptance_criteria="Таблица с полями, источниками и пометкой по качеству данных.",
        points_reward=100,
        deadline_at=now + timedelta(days=2),
        status=TaskStatus.REVISION_REQUESTED.value,
        created_by=staff.id,
        selected_executor_id=research_student.id,
    )
    pending_task = Task(
        title="Собрать FAQ по магистерской программе",
        description="Нужно унифицировать ответы на повторяющиеся вопросы абитуриентов и подготовить публикационный вариант.",
        category="content",
        required_skills=["editing", "documentation"],
        acceptance_criteria="FAQ в markdown и список открытых вопросов для команды программы.",
        points_reward=70,
        deadline_at=now + timedelta(days=7),
        status=TaskStatus.PENDING_MODERATION.value,
        created_by=coordinator.id,
    )
    draft_task = Task(
        title="Обновить описание лабораторного практикума",
        description="Требуется переписать и структурировать инструкцию для нового потока студентов в markdown с новыми требованиями.",
        category="content",
        required_skills=["editing", "technical-writing"],
        acceptance_criteria="Markdown-документ со структурой, примерами и блоком FAQ.",
        points_reward=60,
        deadline_at=now + timedelta(days=4),
        status=TaskStatus.DRAFT.value,
        created_by=staff.id,
    )
    rejected_task = Task(
        title="Публикация без согласованных исходников",
        description="Демо-задача нужна для показа отклоненного кейса в moderation flow.",
        category="design",
        required_skills=["figma"],
        acceptance_criteria="Архив согласованных исходников.",
        points_reward=40,
        deadline_at=now + timedelta(days=4),
        status=TaskStatus.REJECTED.value,
        created_by=staff.id,
        moderated_by=admin.id,
        moderated_at=now - timedelta(days=1),
        rejection_reason="Нет подтвержденных исходников и прав на материалы.",
    )
    completed_design = Task(
        title="Подготовить карточки спикеров конференции",
        description="Нужно было оформить карточки спикеров и проверить данные для сайта конференции.",
        category="design",
        required_skills=["figma"],
        acceptance_criteria="Набор карточек и исходники.",
        points_reward=50,
        deadline_at=now - timedelta(days=15),
        status=TaskStatus.COMPLETED.value,
        created_by=staff.id,
        selected_executor_id=student.id,
    )
    completed_registry = Task(
        title="Собрать реестр студенческих кружков",
        description="Нужно было агрегировать и проверить список студенческих кружков факультета.",
        category="analytics",
        required_skills=["research", "sql"],
        acceptance_criteria="CSV и заметка по структуре.",
        points_reward=70,
        deadline_at=now - timedelta(days=10),
        status=TaskStatus.COMPLETED.value,
        created_by=coordinator.id,
        selected_executor_id=student.id,
    )
    completed_dashboard = Task(
        title="Собрать аналитический отчет по обращениям студентов",
        description="Нужно было очистить выгрузку обращений, сгруппировать темы и подготовить выводы для операционной команды.",
        category="analytics",
        required_skills=["python", "sql", "dashboards"],
        acceptance_criteria="CSV, SQL-скрипт и слайды с выводами.",
        points_reward=90,
        deadline_at=now - timedelta(days=8),
        status=TaskStatus.COMPLETED.value,
        created_by=staff.id,
        selected_executor_id=analyst_student.id,
    )
    completed_content = Task(
        title="Подготовить серию постов про стажировки",
        description="Нужно было написать и отредактировать серию постов для каналов факультета.",
        category="content",
        required_skills=["copywriting", "editing"],
        acceptance_criteria="5 готовых публикаций и редакционный комментарий.",
        points_reward=65,
        deadline_at=now - timedelta(days=6),
        status=TaskStatus.COMPLETED.value,
        created_by=coordinator.id,
        selected_executor_id=content_student.id,
    )
    completed_research = Task(
        title="Проверить базу партнерских лабораторий",
        description="Нужно было перепроверить контакты и описания партнерских лабораторий для страницы программы.",
        category="research",
        required_skills=["research", "documentation"],
        acceptance_criteria="Актуализированная таблица и список неполных карточек.",
        points_reward=85,
        deadline_at=now - timedelta(days=12),
        status=TaskStatus.COMPLETED.value,
        created_by=staff.id,
        selected_executor_id=research_student.id,
    )
    db.add_all(
        [
            open_design,
            open_analytics,
            in_selection,
            in_progress,
            revision_requested,
            pending_task,
            draft_task,
            rejected_task,
            completed_design,
            completed_registry,
            completed_dashboard,
            completed_content,
            completed_research,
        ]
    )
    db.flush()

    completed_design.updated_at = completed_design.deadline_at - timedelta(hours=5)
    completed_registry.updated_at = completed_registry.deadline_at - timedelta(hours=2)
    completed_dashboard.updated_at = completed_dashboard.deadline_at + timedelta(hours=6)
    completed_content.updated_at = completed_content.deadline_at - timedelta(hours=3)
    completed_research.updated_at = completed_research.deadline_at - timedelta(hours=1)

    db.add_all(
        [
            Application(
                task_id=in_selection.id,
                student_id=student.id,
                cover_letter="Есть опыт подготовки welcome-материалов и студенческих гайдов.",
                status=ApplicationStatus.PENDING.value,
            ),
            Application(
                task_id=in_selection.id,
                student_id=content_student.id,
                cover_letter="Могу собрать тексты, вычитать FAQ и упаковать структуру для рассылки.",
                status=ApplicationStatus.PENDING.value,
            ),
            Application(
                task_id=in_progress.id,
                student_id=content_student.id,
                cover_letter="Уже делал лендинги и работал с event-коммуникациями.",
                status=ApplicationStatus.SELECTED.value,
            ),
            Application(
                task_id=revision_requested.id,
                student_id=research_student.id,
                cover_letter="Быстро соберу источники и добавлю верификацию по каждому кружку.",
                status=ApplicationStatus.SELECTED.value,
            ),
        ]
    )

    db.add_all(
        [
            Message(task_id=in_progress.id, author_id=coordinator.id, body="Нужен упор на CTA и понятную сетку блоков."),
            Message(task_id=in_progress.id, author_id=content_student.id, body="Принял, сегодня пришлю структуру и тексты первого экрана."),
            Message(task_id=revision_requested.id, author_id=staff.id, body="Нужно добавить источники по двум кружкам и отдельно отметить спорные контакты."),
            Message(task_id=revision_requested.id, author_id=research_student.id, body="Дорабатываю таблицу и добавлю пометки по качеству данных."),
        ]
    )

    db.add(
        Submission(
            task_id=revision_requested.id,
            student_id=research_student.id,
            content_text="Черновик реестра с первичной проверкой контактов и ссылками на источники.",
            comment="Первая версия, ещё перепроверяю спорные записи.",
            revision_round=1,
            created_at=now - timedelta(hours=12),
        )
    )

    db.add_all(
        [
            Review(
                task_id=completed_design.id,
                reviewer_id=staff.id,
                student_id=student.id,
                score=5,
                comment="Сильная работа и аккуратные визуалы.",
                is_positive=True,
            ),
            Review(
                task_id=completed_registry.id,
                reviewer_id=coordinator.id,
                student_id=student.id,
                score=4,
                comment="Хорошая аналитика и точная структура.",
                is_positive=True,
            ),
            Review(
                task_id=completed_dashboard.id,
                reviewer_id=staff.id,
                student_id=analyst_student.id,
                score=5,
                comment="Отличный разбор и качественный дашборд.",
                is_positive=True,
            ),
            Review(
                task_id=completed_content.id,
                reviewer_id=coordinator.id,
                student_id=content_student.id,
                score=4,
                comment="Тексты собраны аккуратно и с нужным тоном.",
                is_positive=True,
            ),
            Review(
                task_id=completed_research.id,
                reviewer_id=staff.id,
                student_id=research_student.id,
                score=4,
                comment="Хорошая фактчекинг-работа и внятные пометки.",
                is_positive=True,
            ),
        ]
    )

    db.add_all(
        [
            PointsTransaction(
                student_id=student.id,
                task_id=completed_design.id,
                type=PointsTransactionType.TASK_REWARD.value,
                delta=50,
                reason="Reward for completed demo task",
                created_by=staff.id,
            ),
            PointsTransaction(
                student_id=student.id,
                task_id=completed_registry.id,
                type=PointsTransactionType.TASK_REWARD.value,
                delta=70,
                reason="Reward for completed demo task",
                created_by=coordinator.id,
            ),
            PointsTransaction(
                student_id=analyst_student.id,
                task_id=completed_dashboard.id,
                type=PointsTransactionType.TASK_REWARD.value,
                delta=90,
                reason="Reward for completed analytics task",
                created_by=staff.id,
            ),
            PointsTransaction(
                student_id=content_student.id,
                task_id=completed_content.id,
                type=PointsTransactionType.TASK_REWARD.value,
                delta=65,
                reason="Reward for completed content task",
                created_by=coordinator.id,
            ),
            PointsTransaction(
                student_id=research_student.id,
                task_id=completed_research.id,
                type=PointsTransactionType.TASK_REWARD.value,
                delta=85,
                reason="Reward for completed research task",
                created_by=staff.id,
            ),
            PointsTransaction(
                student_id=analyst_student.id,
                task_id=None,
                type=PointsTransactionType.MANUAL_ADJUSTMENT.value,
                delta=20,
                reason="Bonus for proactive support in analytics sprint.",
                created_by=admin.id,
            ),
        ]
    )

    db.add_all(
        [
            ModerationCase(
                task_id=revision_requested.id,
                type=ModerationCaseType.POINTS_ISSUE.value,
                status=ModerationCaseStatus.OPEN.value,
                description="Студент запросил уточнение, как будет оцениваться доработка после revision request.",
                opened_by=research_student.id,
                assigned_admin_id=admin.id,
            ),
            ModerationCase(
                task_id=open_analytics.id,
                type=ModerationCaseType.CONTENT_REPORT.value,
                status=ModerationCaseStatus.RESOLVED.value,
                description="Проверка корректности исходных данных для аналитического дашборда.",
                opened_by=coordinator.id,
                assigned_admin_id=admin.id,
                resolution="Источники подтверждены, задача оставлена в публикации.",
            ),
        ]
    )

    db.flush()

    for student_id in [student.id, analyst_student.id, content_student.id, research_student.id]:
        recalculate_student_profile(db, student_id)

    db.commit()
