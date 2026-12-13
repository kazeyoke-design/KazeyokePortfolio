# NENAGI 管理画面（CMS）セットアップ手順

作品や依頼空きを、コードを触らずにブラウザの管理画面から更新できるようにする仕組みです。
管理画面の住所は `https://nenagi.com/admin` です。

鍵は2つかけます。

1. **Cloudflare Access** — 許可したメールアドレスの人以外は、管理画面自体が見えません
2. **GitHubログイン** — 保存できるのは、あなた（kazeyoke-design）のアカウントだけです

秘密の値（Client Secret など）は、チャットにもコード（GitHub）にも書かないでください。
入れる場所は Cloudflare の保管場所だけです。

## A. GitHub 側（ログインの受け付け先を登録する）

1. GitHub の Settings → Developer settings → OAuth Apps → New OAuth App を開く
2. 次のとおり入力する
   - Application name: `NENAGI CMS`
   - Homepage URL: `https://nenagi.com`
   - Authorization callback URL: `https://nenagi.com/api/callback`
     （この住所は1文字でも違うとログインできません）
3. 作成後に表示される **Client ID** を控える
4. **Client Secret** を生成して控える（誰にも見せない・チャットに貼らない）

## B. Cloudflare Pages 側（秘密の値を安全な保管場所に入れる）

1. Cloudflare ダッシュボード → Workers & Pages → NENAGI のプロジェクト（kazeyokeportfolio）→ Settings
2. Variables and Secrets（環境変数とシークレット）を開く
3. Production 環境に、次の2つを「Secret（暗号化）」として追加する
   - `GITHUB_CLIENT_ID` … Aで控えた Client ID
   - `GITHUB_CLIENT_SECRET` … Aで控えた Client Secret
4. ビルド用ではなく、実行時（Functions が読める場所）に入っているか確認する

## C. Cloudflare Access 側（管理画面に鍵1をかける）

1. Cloudflare ダッシュボード → Zero Trust → Access → Applications → Add an application
2. 対象に `nenagi.com/admin` を指定する（`/admin/*` も含める）
3. あわせて `nenagi.com/api/*`（ログイン受け付け）も同じ対象に含める
4. 許可する人を、あなたのメールアドレスだけに絞るポリシーを作る
5. ログイン方法（メールに届くワンタイムコード等）を選ぶ
6. 反映後、シークレットウィンドウで `https://nenagi.com/admin` を開き、
   許可されていない状態では中が見えないことを確認する

無料枠で収まる想定ですが、Cloudflare Access の無料枠の条件は
設定時に画面で確認してください。

## D. 反映後の確認

- [ ] 管理画面で GitHub ログインができる
- [ ] 作品リストをドラッグで並べ替えられる
- [ ] 下書き保存しても本番サイトにすぐ出ない
- [ ] 公開ボタンを押したときだけ本番に反映される
- [ ] 一般の訪問者が管理画面に触れない
- [ ] 依頼空き（○△×）を入力すると、トップページに表示される

## 普段の使い方

1. `https://nenagi.com/admin` を開いてログインする
2. 「作品管理」で作品を追加・編集する。並び替えはドラッグ
3. 「公開する」をオフにすると下書きになり、サイトに出ない
4. 保存はまず下書きとして残り、公開ボタンを押すと本番サイトに反映される
5. 「サイト情報」で依頼空き（月ごと ○△×）を入力する。
   何も入力していない間は、トップページに依頼空きは表示されない

## 仕組みのメモ（保守用）

- 作品データ: `data/works.json`（配列の順序＝表示順）
- サイト情報: `data/site.json`（依頼空き・リンク・プロフィール欄）
- 管理画面: `admin/index.html` / `admin/config.yml`（Decap CMS 3.19.0）
- ログイン受け付け: `functions/api/auth.js` / `functions/api/callback.js`
  （Cloudflare Pages Functions。環境変数は上記2つ）
- 旧 `js/works.js` は移行確認が終わるまで残してある（読み込まれていない）
- PSD原本は `.gitignore` で除外済み（`*.psd`）
