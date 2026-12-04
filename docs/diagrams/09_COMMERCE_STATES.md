# Trạng thái thương mại

```mermaid
stateDiagram-v2
    state Order {
      [*] --> NEW
      NEW --> CONFIRMED
      CONFIRMED --> PREPARING
      PREPARING --> PACKED
      PACKED --> HANDED_OVER
      HANDED_OVER --> IN_TRANSIT
      HANDED_OVER --> DELIVERED
      IN_TRANSIT --> DELIVERED
      IN_TRANSIT --> DELIVERY_FAILED
      HANDED_OVER --> DELIVERY_FAILED
      DELIVERY_FAILED --> CANCELLED : kiểm nhận kiện hoàn
      DELIVERED --> COMPLETED
      NEW --> CANCELLED : hủy hoặc hết hạn
      CONFIRMED --> CANCELLED
      PREPARING --> CANCELLED
      PACKED --> CANCELLED
    }
    state Inventory {
      [*] --> HELD
      HELD --> RELEASED : hủy hoặc hết hạn
      HELD --> CONSUMED : bàn giao
      CONSUMED --> RESTOCKED : kiện giao thất bại đã kiểm
    }
    state Payment {
      [*] --> COD_PENDING
      [*] --> AWAITING
      COD_PENDING --> PAID : giao và thu hộ
      AWAITING --> PAID : IPN ký hợp lệ
      AWAITING --> FAILED
      AWAITING --> EXPIRED
      AWAITING --> CANCELLED
      PAID --> PARTIAL_REFUND
      PARTIAL_REFUND --> REFUNDED
      PAID --> REFUNDED
    }
    state ReturnCase {
      [*] --> REQUESTED
      REQUESTED --> APPROVED
      REQUESTED --> REJECTED
      APPROVED --> RECEIVED
      RECEIVED --> REFUNDED
      RECEIVED --> CLOSED
    }
```

Trạng thái của từng vận đơn gồm DISPATCHED, IN_TRANSIT, DELIVERED, FAILED và RETURNED. Hồ sơ hoạt động ghi mỗi lần đổi trạng thái, chứng từ và người thực hiện hoặc worker.
