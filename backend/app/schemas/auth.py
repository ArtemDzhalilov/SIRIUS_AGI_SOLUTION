from app.schemas.base import APIModel


class DemoLoginRequest(APIModel):
    email: str


class DemoUser(APIModel):
    id: str
    email: str
    full_name: str
    role: str


class DemoLoginResponse(APIModel):
    access_token: str
    token_type: str = "bearer"
    user: DemoUser
