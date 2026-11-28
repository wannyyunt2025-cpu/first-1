BEGIN;

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS image_captions TEXT[];

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('project-images', 'project-images', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets
    WHERE id = 'project-images'
      AND public IS FALSE
      AND file_size_limit = 5242880
      AND allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
  ) THEN
    RAISE EXCEPTION 'Existing project-images bucket has a different configuration';
  END IF;
END $$;

DROP POLICY IF EXISTS "Read images of published projects" ON storage.objects;
CREATE POLICY "Read images of published projects" ON storage.objects
  FOR SELECT TO anon, authenticated USING (
    bucket_id = 'project-images'
    AND EXISTS (
      SELECT 1 FROM public.projects AS project
      WHERE project.is_public
        AND ('storage://project-images/' || storage.objects.name) = ANY(project.images)
    )
  );

DROP POLICY IF EXISTS "Site admins can read project images" ON storage.objects;
CREATE POLICY "Site admins can read project images" ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'project-images'
    AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "Site admins can upload project images" ON storage.objects;
CREATE POLICY "Site admins can upload project images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'project-images'
    AND name ~ '^[0-9a-f-]{36}\.(jpg|png|webp)$'
    AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = (SELECT auth.uid()))
  );

COMMIT;
