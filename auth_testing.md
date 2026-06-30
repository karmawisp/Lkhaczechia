# Auth Testing — AutoProfit AI (Bearer token, JWT)

Token is returned in login/register response as `access_token` and stored in localStorage `ap_token`.
Frontend sends `Authorization: Bearer <token>`. Cookies are also set but Bearer is primary.

## Accounts
- Admin: admin@autoprofit.ai / admin123  (role admin, plan enterprise)
- Demo:  demo@autoprofit.ai / demo123     (role user, plan pro)

## API smoke test
```
API=$(grep REACT_APP_BACKEND_URL /app/frontend/.env | cut -d= -f2)
curl -s -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d '{"email":"demo@autoprofit.ai","password":"demo123"}'
# -> { user:{...}, access_token:"..." }
TOKEN=...   # from above
curl -s "$API/api/auth/me" -H "Authorization: Bearer $TOKEN"
curl -s "$API/api/dashboard" -H "Authorization: Bearer $TOKEN"
```
