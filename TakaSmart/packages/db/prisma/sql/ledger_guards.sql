-- Add to the first migration (docs section 4, "Key constraints").
ALTER TABLE credit_ledger ADD CONSTRAINT credit_ledger_balance_nonneg CHECK (balance_after_cents >= 0);

CREATE OR REPLACE FUNCTION credit_ledger_immutable() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'credit_ledger is append-only';
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER credit_ledger_no_update_delete
  BEFORE UPDATE OR DELETE ON credit_ledger
  FOR EACH ROW EXECUTE FUNCTION credit_ledger_immutable();
