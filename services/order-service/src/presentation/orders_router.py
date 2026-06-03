from fastapi import APIRouter

router = APIRouter(prefix="/orders", tags=["orders"])

# Note: the main create-order, get-by-id, list-orders and top /health are defined
# directly in src/main.py (using lifespan state for hexagonal wiring of use cases,
# repo and publisher). This router is kept minimal to avoid route conflicts
# and only exposes /orders/health for convenience.

@router.get("/health")
async def health():
    return {"status": "healthy", "service": "order-service"}
