-- 1. Global Shared World Tables (NO rooms, NO scores, NO host/guest)
CREATE TABLE IF NOT EXISTS public.global_players (
  player_id uuid PRIMARY KEY,
  username text NOT NULL,
  avatar_color text NOT NULL DEFAULT '#f07b3f',
  pos_x double precision NOT NULL DEFAULT 0,
  pos_y double precision NOT NULL DEFAULT 1.66,
  pos_z double precision NOT NULL DEFAULT 5.9,
  rot_yaw double precision NOT NULL DEFAULT 0,
  rot_pitch double precision NOT NULL DEFAULT -0.06,
  animation_state text NOT NULL DEFAULT 'idle' CHECK (animation_state IN ('idle', 'walk', 'sprint', 'seated', 'whiteboard')),
  seated_pc_id text NULL CHECK (seated_pc_id IS NULL OR seated_pc_id ~ '^PC-(0[1-9]|1[0-6])$'),
  connection_status text NOT NULL DEFAULT 'online' CHECK (connection_status IN ('online', 'reconnecting', 'offline')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS global_players_unique_seat_idx
  ON public.global_players (seated_pc_id)
  WHERE seated_pc_id IS NOT NULL AND connection_status = 'online';

CREATE INDEX IF NOT EXISTS global_players_status_last_seen_idx
  ON public.global_players (connection_status, last_seen);

CREATE TABLE IF NOT EXISTS public.global_player_secrets (
  player_id uuid PRIMARY KEY REFERENCES public.global_players(player_id) ON DELETE CASCADE,
  session_token text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.global_world_state (
  world_key text PRIMARY KEY DEFAULT 'main',
  projector jsonb NOT NULL DEFAULT '{"poweredOn":true,"youtubeUrl":"","videoId":null,"muted":false,"brightness":0.95}'::jsonb,
  whiteboard jsonb NOT NULL DEFAULT '{"hasDefaultNotes":true,"strokes":[]}'::jsonb,
  workstations jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.global_world_state (world_key)
VALUES ('main')
ON CONFLICT (world_key) DO NOTHING;

-- 2. Strict Row Level Security (Read-only SELECT on public state, NO direct mutations)
ALTER TABLE public.global_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_player_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_world_state ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.global_players TO anon, authenticated;
GRANT SELECT ON TABLE public.global_world_state TO anon, authenticated;
REVOKE ALL ON TABLE public.global_player_secrets FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'global_players' AND policyname = 'global_players_public_select'
  ) THEN
    CREATE POLICY "global_players_public_select" ON public.global_players
      FOR SELECT TO anon, authenticated USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'global_world_state' AND policyname = 'global_world_state_public_select'
  ) THEN
    CREATE POLICY "global_world_state_public_select" ON public.global_world_state
      FOR SELECT TO anon, authenticated USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'global_players'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.global_players;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'global_world_state'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.global_world_state;
  END IF;
END
$$;

-- 3. Internal Stale Cleanup & Snapshot Functions
CREATE OR REPLACE FUNCTION public.global_cleanup_stale(
  p_timeout_sec int DEFAULT 35
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_timeout int := GREATEST(5, LEAST(COALESCE(p_timeout_sec, 35), 120));
BEGIN
  UPDATE public.global_players
  SET connection_status = 'offline',
      seated_pc_id = NULL,
      animation_state = 'idle'
  WHERE connection_status <> 'offline'
    AND last_seen < (now() - make_interval(secs => v_timeout));

  UPDATE public.global_player_secrets s
  SET session_token = '',
      updated_at = now()
  WHERE s.session_token <> ''
    AND EXISTS (
      SELECT 1 FROM public.global_players gp
      WHERE gp.player_id = s.player_id AND gp.connection_status = 'offline'
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.global_world_snapshot()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_players jsonb;
  v_world public.global_world_state%ROWTYPE;
BEGIN
  SELECT COALESCE(jsonb_agg(to_jsonb(gp) ORDER BY gp.joined_at ASC, gp.player_id ASC), '[]'::jsonb)
  INTO v_players
  FROM public.global_players gp
  WHERE gp.connection_status = 'online';

  SELECT * INTO v_world FROM public.global_world_state WHERE world_key = 'main';

  RETURN jsonb_build_object(
    'ok', true,
    'players', v_players,
    'world', to_jsonb(v_world)
  );
END;
$$;

-- 4. Client-Callable Authoritative Global Session RPCs
CREATE OR REPLACE FUNCTION public.global_player_join(
  p_player_id uuid,
  p_username text,
  p_avatar_color text DEFAULT '#f07b3f',
  p_pos_x double precision DEFAULT 0,
  p_pos_y double precision DEFAULT 1.66,
  p_pos_z double precision DEFAULT 5.9,
  p_rot_yaw double precision DEFAULT 0,
  p_rot_pitch double precision DEFAULT -0.06
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_name text := left(btrim(COALESCE(p_username, '')), 24);
  v_color text := CASE WHEN p_avatar_color ~ '^#[0-9a-fA-F]{6}$' THEN p_avatar_color ELSE '#f07b3f' END;
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
BEGIN
  IF p_player_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_PLAYER_ID');
  END IF;

  IF v_clean_name = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USERNAME');
  END IF;

  PERFORM public.global_cleanup_stale(35);

  INSERT INTO public.global_players (
    player_id, username, avatar_color,
    pos_x, pos_y, pos_z, rot_yaw, rot_pitch,
    animation_state, seated_pc_id, connection_status, joined_at, last_seen
  )
  VALUES (
    p_player_id, v_clean_name, v_color,
    COALESCE(p_pos_x, 0), COALESCE(p_pos_y, 1.66), COALESCE(p_pos_z, 5.9),
    COALESCE(p_rot_yaw, 0), COALESCE(p_rot_pitch, -0.06),
    'idle', NULL, 'online', now(), now()
  )
  ON CONFLICT (player_id)
  DO UPDATE SET
    username = EXCLUDED.username,
    avatar_color = EXCLUDED.avatar_color,
    pos_x = EXCLUDED.pos_x,
    pos_y = EXCLUDED.pos_y,
    pos_z = EXCLUDED.pos_z,
    rot_yaw = EXCLUDED.rot_yaw,
    rot_pitch = EXCLUDED.rot_pitch,
    animation_state = 'idle',
    seated_pc_id = NULL,
    connection_status = 'online',
    last_seen = now();

  INSERT INTO public.global_player_secrets (player_id, session_token, updated_at)
  VALUES (p_player_id, v_token, now())
  ON CONFLICT (player_id)
  DO UPDATE SET session_token = EXCLUDED.session_token, updated_at = now();

  RETURN public.global_world_snapshot() || jsonb_build_object('session_token', v_token);
END;
$$;

CREATE OR REPLACE FUNCTION public.global_player_heartbeat(
  p_player_id uuid,
  p_session_token text,
  p_pos_x double precision DEFAULT NULL,
  p_pos_y double precision DEFAULT NULL,
  p_pos_z double precision DEFAULT NULL,
  p_rot_yaw double precision DEFAULT NULL,
  p_rot_pitch double precision DEFAULT NULL,
  p_animation_state text DEFAULT NULL,
  p_timeout_sec int DEFAULT 35
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_valid boolean;
  v_anim text;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.global_player_secrets
    WHERE player_id = p_player_id AND session_token <> '' AND session_token = p_session_token
  ) INTO v_valid;

  IF NOT v_valid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED');
  END IF;

  v_anim := CASE
    WHEN p_animation_state IN ('idle', 'walk', 'sprint', 'seated', 'whiteboard') THEN p_animation_state
    ELSE NULL
  END;

  UPDATE public.global_players
  SET connection_status = 'online',
      last_seen = now(),
      pos_x = COALESCE(p_pos_x, pos_x),
      pos_y = COALESCE(p_pos_y, pos_y),
      pos_z = COALESCE(p_pos_z, pos_z),
      rot_yaw = COALESCE(p_rot_yaw, rot_yaw),
      rot_pitch = COALESCE(p_rot_pitch, rot_pitch),
      animation_state = COALESCE(v_anim, animation_state)
  WHERE player_id = p_player_id;

  PERFORM public.global_cleanup_stale(p_timeout_sec);
  RETURN public.global_world_snapshot();
END;
$$;

CREATE OR REPLACE FUNCTION public.global_player_leave(
  p_player_id uuid,
  p_session_token text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_valid boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.global_player_secrets
    WHERE player_id = p_player_id AND session_token <> '' AND session_token = p_session_token
  ) INTO v_valid;

  IF NOT v_valid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED');
  END IF;

  UPDATE public.global_players
  SET connection_status = 'offline',
      seated_pc_id = NULL,
      animation_state = 'idle'
  WHERE player_id = p_player_id;

  UPDATE public.global_player_secrets
  SET session_token = '', updated_at = now()
  WHERE player_id = p_player_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.global_claim_workstation(
  p_player_id uuid,
  p_session_token text,
  p_pc_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_valid boolean;
  v_holder uuid;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.global_player_secrets
    WHERE player_id = p_player_id AND session_token <> '' AND session_token = p_session_token
  ) INTO v_valid;

  IF NOT v_valid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED');
  END IF;

  IF p_pc_id IS NOT NULL AND p_pc_id !~ '^PC-(0[1-9]|1[0-6])$' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_PC_ID');
  END IF;

  PERFORM public.global_cleanup_stale(35);

  IF p_pc_id IS NOT NULL THEN
    SELECT player_id INTO v_holder
    FROM public.global_players
    WHERE seated_pc_id = p_pc_id AND connection_status = 'online'
    FOR UPDATE;

    IF v_holder IS NOT NULL AND v_holder <> p_player_id THEN
      RETURN jsonb_build_object('ok', false, 'error', 'SEAT_TAKEN', 'holder_id', v_holder);
    END IF;
  END IF;

  UPDATE public.global_players
  SET seated_pc_id = p_pc_id,
      animation_state = CASE WHEN p_pc_id IS NOT NULL THEN 'seated' WHEN animation_state = 'seated' THEN 'idle' ELSE animation_state END,
      connection_status = 'online',
      last_seen = now()
  WHERE player_id = p_player_id;

  RETURN public.global_world_snapshot();
END;
$$;

CREATE OR REPLACE FUNCTION public.global_sync_world_state(
  p_player_id uuid,
  p_session_token text,
  p_patch_type text,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_valid boolean;
  v_world public.global_world_state%ROWTYPE;
  v_wb jsonb;
  v_strokes jsonb;
  v_len int;
  v_ws jsonb;
  v_pc_id text;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.global_player_secrets
    WHERE player_id = p_player_id AND session_token <> '' AND session_token = p_session_token
  ) INTO v_valid;

  IF NOT v_valid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'UNAUTHORIZED');
  END IF;

  SELECT * INTO v_world FROM public.global_world_state WHERE world_key = 'main' FOR UPDATE;

  IF p_patch_type = 'projector' THEN
    UPDATE public.global_world_state
    SET projector = COALESCE(p_payload, '{}'::jsonb), updated_at = now()
    WHERE world_key = 'main';
  ELSIF p_patch_type = 'whiteboard_clear' THEN
    UPDATE public.global_world_state
    SET whiteboard = '{"hasDefaultNotes":false,"strokes":[]}'::jsonb, updated_at = now()
    WHERE world_key = 'main';
  ELSIF p_patch_type = 'whiteboard_reset' THEN
    UPDATE public.global_world_state
    SET whiteboard = '{"hasDefaultNotes":true,"strokes":[]}'::jsonb, updated_at = now()
    WHERE world_key = 'main';
  ELSIF p_patch_type = 'whiteboard_stroke' THEN
    v_wb := COALESCE(v_world.whiteboard, '{"hasDefaultNotes":true,"strokes":[]}'::jsonb);
    v_strokes := COALESCE(v_wb -> 'strokes', '[]'::jsonb) || jsonb_build_array(p_payload);
    v_len := jsonb_array_length(v_strokes);
    IF v_len > 400 THEN
      SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
      INTO v_strokes
      FROM (
        SELECT elem FROM jsonb_array_elements(v_strokes) WITH ORDINALITY AS t(elem, ord)
        WHERE ord > (v_len - 400)
      ) sub;
    END IF;
    v_wb := jsonb_set(v_wb, '{strokes}', v_strokes, true);
    UPDATE public.global_world_state
    SET whiteboard = v_wb, updated_at = now()
    WHERE world_key = 'main';
  ELSIF p_patch_type = 'workstation' THEN
    v_pc_id := p_payload ->> 'pcId';
    IF v_pc_id IS NULL OR v_pc_id !~ '^PC-(0[1-9]|1[0-6])$' THEN
      RETURN jsonb_build_object('ok', false, 'error', 'INVALID_PC_ID');
    END IF;
    v_ws := COALESCE(v_world.workstations, '{}'::jsonb);
    v_ws := jsonb_set(v_ws, ARRAY[v_pc_id], p_payload, true);
    UPDATE public.global_world_state
    SET workstations = v_ws, updated_at = now()
    WHERE world_key = 'main';
  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_PATCH_TYPE');
  END IF;

  UPDATE public.global_players
  SET last_seen = now(), connection_status = 'online'
  WHERE player_id = p_player_id;

  RETURN public.global_world_snapshot();
END;
$$;

REVOKE ALL ON FUNCTION public.global_cleanup_stale(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.global_world_snapshot() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.global_player_join(uuid, text, text, double precision, double precision, double precision, double precision, double precision) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.global_player_heartbeat(uuid, text, double precision, double precision, double precision, double precision, double precision, text, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.global_player_leave(uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.global_claim_workstation(uuid, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.global_sync_world_state(uuid, text, text, jsonb) TO anon, authenticated;
