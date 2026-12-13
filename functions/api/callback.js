/**
 * Decap CMS の GitHub ログイン受け付け（戻り側）
 *
 * GitHub でログインが終わると、ここに戻ってくる。
 * 一時コードをアクセストークンに交換し、管理画面（開いた元の画面）へ
 * postMessage で渡す。トークンはこの画面の中だけで扱い、保存しない。
 *
 * 必要な設定（Cloudflare Pages の Variables and Secrets に入れる）:
 *   GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET
 * 設定手順は CMS-SETUP.md を参照。秘密の値はコードには書かない。
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookie = request.headers.get("Cookie") || "";
  const savedState = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("nenagi_oauth_state="))
    ?.slice("nenagi_oauth_state=".length);

  if (!code || !state || !savedState || state !== savedState) {
    return htmlResponse(
      renderResult("error", "ログインの確認に失敗しました。管理画面からやり直してください。"),
      400
    );
  }

  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return htmlResponse(
      renderResult("error", "ログイン設定がまだ完了していません。CMS-SETUP.md を確認してください。"),
      500
    );
  }

  let token;
  try {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });
    const tokenData = await tokenRes.json();
    token = tokenData.access_token;
    if (!token) {
      throw new Error(tokenData.error_description || "no access_token");
    }
  } catch (error) {
    return htmlResponse(
      renderResult("error", "GitHubとの通信に失敗しました。時間をおいてやり直してください。"),
      502
    );
  }

  return htmlResponse(renderResult("success", token));
}

function htmlResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // 合言葉クッキーは使い終わったので消す
      "Set-Cookie":
        "nenagi_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Decap CMS が受け取る形式で、開いた元の画面へ結果を渡す小さなページ。
 * 形式: "authorization:github:success:{\"token\":\"...\",\"provider\":\"github\"}"
 */
function renderResult(status, value) {
  const payload =
    status === "success"
      ? JSON.stringify({ token: value, provider: "github" })
      : JSON.stringify({ error: value });
  const message = `authorization:github:${status}:${payload}`;
  const visible =
    status === "success"
      ? "ログインできました。この画面は自動で閉じます。"
      : value;

  return `<!DOCTYPE html>
<html lang="ja">
<head><meta charset="UTF-8"><title>NENAGI 管理画面 ログイン</title></head>
<body>
<p>${visible}</p>
<script>
  (function () {
    var message = ${JSON.stringify(message)};
    function send(event) {
      if (window.opener) {
        window.opener.postMessage(message, event.origin);
      }
    }
    window.addEventListener("message", send, false);
    if (window.opener) {
      window.opener.postMessage("authorizing:github", "*");
    }
  })();
</script>
</body>
</html>`;
}
