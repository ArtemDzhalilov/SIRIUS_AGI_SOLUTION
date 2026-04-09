from app.db.models.entities import UserRole

ROLE_STUDENT = UserRole.STUDENT.value
ROLE_STAFF = UserRole.STAFF.value
ROLE_ADMIN = UserRole.ADMIN.value

ALL_ROLES = {
    ROLE_STUDENT,
    ROLE_STAFF,
    ROLE_ADMIN,
}
