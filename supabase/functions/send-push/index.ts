// 담이랑 채팅 푸시 발송 Edge Function
// 메시지 보낸 사람이 호출하면, 상대의 모든 기기 구독으로 Web Push를 보낸다.
// 필요한 시크릿 (Supabase 대시보드 > Edge Functions > Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (예: mailto:you@example.com)
// SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY 는 자동 주입된다.

import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const NAMES: Record<string, string> = { junhyeok: "준혁", dami: "담이" };
const CHAT_URL = "https://functionalhong-ops.github.io/dami-chat/";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY");
    const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY");
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com";
    if (!vapidPublic || !vapidPrivate) {
      return json({ error: "VAPID 시크릿이 설정되지 않았어요." }, 500);
    }
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    // 호출자 확인 (로그인한 두 사람만)
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    const email = userData?.user?.email ?? "";
    const sender = email.split("@")[0];
    if (userError || !(sender in NAMES)) {
      return json({ error: "로그인이 필요해요." }, 401);
    }
    const partner = sender === "junhyeok" ? "dami" : "junhyeok";

    const body = await req.json().catch(() => ({}));
    const preview =
      typeof body.preview === "string" && body.preview.trim()
        ? body.preview.trim().slice(0, 120)
        : "새 메시지가 왔어요";
    const payload = JSON.stringify({
      title: NAMES[sender],
      body: preview,
      url: CHAT_URL,
    });

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: subs, error: subsError } = await admin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("slot", partner);
    if (subsError) return json({ error: subsError.message }, 500);
    if (!subs || subs.length === 0) return json({ sent: 0, reason: "상대 구독 없음" });

    let sent = 0;
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
          { TTL: 60 * 60 * 24 },
        );
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          // 만료된 구독 정리
          await admin.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }
    return json({ sent });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
