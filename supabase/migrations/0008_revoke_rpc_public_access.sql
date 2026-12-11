-- Explicitly revoke public/anon/authenticated EXECUTE on server-only payment & reservation RPCs.
-- Mirrors 0004_security_and_index_hardening.sql and 0007_webhook_idempotency_and_restock_rpc.sql.

revoke all on function public.confirm_order_payment(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(uuid, text, text, text) to service_role;

revoke all on function public.release_order_reservation(uuid, text, text) from public, anon, authenticated;
grant execute on function public.release_order_reservation(uuid, text, text) to service_role;
