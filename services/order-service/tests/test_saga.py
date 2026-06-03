import pytest
from unittest.mock import AsyncMock, MagicMock
from src.application.saga import SagaOrchestrator
from src.domain.order import Order, OrderItem, OrderStatus

@pytest.mark.asyncio
async def test_saga_confirms_on_inventory_reserved():
    # Mocks
    mock_repo = AsyncMock()
    mock_publisher = AsyncMock()

    # Setup existing order
    order = Order.create("u-1", [OrderItem("p-1", 2)])
    mock_repo.get_by_id.return_value = order

    saga = SagaOrchestrator(mock_repo, mock_publisher)

    await saga.handle_inventory_reserved({
        "orderId": order.id,
        "productId": "p-1",
        "quantity": 2
    })

    assert order.status == OrderStatus.CONFIRMED
    mock_repo.save.assert_awaited_once()
    mock_publisher.publish.assert_awaited()  # should publish confirmed

@pytest.mark.asyncio
async def test_saga_cancels_on_reservation_failed():
    mock_repo = AsyncMock()
    mock_publisher = AsyncMock()

    order = Order.create("u-1", [OrderItem("p-1", 2)])
    mock_repo.get_by_id.return_value = order

    saga = SagaOrchestrator(mock_repo, mock_publisher)

    await saga.handle_inventory_reservation_failed({
        "orderId": order.id,
        "reason": "out of stock"
    })

    assert order.status == OrderStatus.CANCELLED
    # Check that cancelled event was published (with at least the key fields)
    mock_publisher.publish.assert_awaited()
    call_args = mock_publisher.publish.await_args
    assert call_args[0][0] == "order.v1.cancelled"
    assert "orderId" in call_args[0][1]
    assert call_args[0][1]["status"] == "cancelled"
