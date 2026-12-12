DROP POLICY "signed in read donations" ON public.donations;
CREATE POLICY "read available or involved donations" ON public.donations FOR SELECT TO authenticated
  USING (claimed_by IS NULL OR (select auth.uid()) = user_id OR claimed_by = (select auth.uid()));

CREATE TABLE public.donation_contacts (
  donation_id uuid PRIMARY KEY REFERENCES public.donations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  contact text NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.donation_contacts TO authenticated;
GRANT ALL ON public.donation_contacts TO service_role;
ALTER TABLE public.donation_contacts ENABLE ROW LEVEL SECURITY;
CREATE INDEX donation_contacts_user_idx ON public.donation_contacts (user_id);
CREATE POLICY "donor or claimer reads contact" ON public.donation_contacts FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR donation_id IN (SELECT id FROM public.donations WHERE claimed_by = (select auth.uid())));
CREATE POLICY "donor inserts contact" ON public.donation_contacts FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND donation_id IN (SELECT id FROM public.donations WHERE user_id = (select auth.uid())));
CREATE POLICY "donor updates contact" ON public.donation_contacts FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "donor deletes contact" ON public.donation_contacts FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

INSERT INTO public.donation_contacts (donation_id, user_id, contact)
  SELECT id, user_id, contact FROM public.donations WHERE contact <> '';
UPDATE public.donations SET contact = '' WHERE contact <> '';
ALTER TABLE public.donations ALTER COLUMN contact SET DEFAULT '';
COMMENT ON COLUMN public.donations.contact IS 'DEPRECATED: replaced by donation_contacts.contact';