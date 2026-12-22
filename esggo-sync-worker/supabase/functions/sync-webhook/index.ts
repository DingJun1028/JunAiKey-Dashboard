import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const payload = await req.json().catch(() => null);
  console.log('[Supabase Edge Function] omniesggo_master event:', payload?.type);

  return new Response(JSON.stringify({ ok: true, receivedAt: Date.now() }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
