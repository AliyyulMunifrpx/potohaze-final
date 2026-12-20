---- SQL untuk migration.sql ----

-- Order Midtrans yang masih terbuka (PENDING  FAILED) nggak bisa ditanyakan ke Fintar: ditutup.

UPDATE "subscription_order"
SET
    "status" = 'CANCELLED'
WHERE
    "status" IN ('PENDING', 'FAILED');

ALTER TABLE "subscription_order"
RENAME COLUMN "midtrans_transaction_id" TO "gateway_transaction_id";

ALTER TABLE "subscription_order"
RENAME COLUMN "redirect_url" TO "checkout_url";

ALTER TABLE "subscription_order" DROP COLUMN "snap_token";

-- id dan link milik Midtrans nggak berarti apa-apa di Fintar:

UPDATE "subscription_order"
SET
    "gateway_transaction_id" = NULL,
    "checkout_url" = NULL;

---------------------------------