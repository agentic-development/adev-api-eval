# Live Spec: Review Moderation System

---
charter: bookstore
status: implemented
risk_level: medium
milestone: v2
revision: 1
charter-revision: 1
created: 2026-05-06
updated: 2026-05-06
---

## Behavioral Contract

Add a status field to reviews (pending/approved/rejected), an admin endpoint to moderate reviews, and update average_rating to only count approved reviews.

### Behaviors

1. New reviews are created with `status: "pending"`.
2. `GET /api/reviews/pending` returns all pending reviews.
3. `PATCH /api/reviews/:id/moderate` with `{ "status": "approved" }` approves a review.
4. `PATCH /api/reviews/:id/moderate` with `{ "status": "rejected" }` rejects a review.
5. `PATCH /api/reviews/:id/moderate` with invalid status returns 400.
6. `PATCH /api/reviews/:id/moderate` for non-existent review returns 404.
7. `GET /api/books/:id` computes average_rating from approved reviews only (fixes integer division bug).

## Acceptance Criteria

- [x] Reviews created with pending status
- [x] Admin moderation endpoint works
- [x] average_rating uses AVG() on approved reviews only
- [x] All existing tests pass
