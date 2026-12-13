/**
 * Decap CMS の GitHub ログイン受け付け（開始側）
 *
 * 管理画面（/admin）で「GitHubでログイン」を押すと、ここに来て
 * GitHub のログイン画面へ案内する。ログイン後は /api/callback に戻る。
 *
 * 必要な設定（Cloudflare Pages の Variables and Secrets に入れる）:
 *   GITHUB_CLIENT_ID     … GitHub OAuth App の Client ID
 *   GITHUB_CLIENT_SECRET … GitHub OAuth App の Client Secret（callback側で使う）
 * 秘密の値はコードには書かない。設定手順は CMS-SETUP.md を参照。
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  if (!env.GITHUB_CLIENT_ID) {
    return new Response(
      "ログイン設定がまだ完了していません（GITHUB_CLIENT_ID 未設定）。CMS-SETUP.md を確認してください。",
      { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  // なりすまし防止のためのランダムな合言葉。callback 側で照合する。
  const state = crypto.randomUUID();

  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorizeUrl.searchParams.set(
    "redirect_uri",
    `${url.origin}/api/callback`
  );
  // repo: 作品データの保存に必要 / user: ログイン者の確認に必要
  authorizeUrl.searchParams.set("scope", "repo,user");
  authorizeUrl.searchParams.set("state", state);

  return new Response(null, {
    status: 302,
    headers: {
      Location: authorizeUrl.toString(),
      "Set-Cookie":
        `nenagi_oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}
