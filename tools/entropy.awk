# 高熵字串偵測：抓型別樣式認不得的自訂金鑰（如 MYAPI_xxx…）。
# 條件：24–64 字元、只含英數/_/-、同時有大寫/小寫/數字、非純十六進位、熵 >= 4.3。
# 公開型金鑰（Supabase publishable）不列入。輸出檔名:行 與遮罩後前綴。
{
  if ($0 ~ /data:image|base64,|integrity|sha512-|sha256-|node_modules|sb_publishable_/) next
  # URL 行整行略過：長網址、百分比編碼路徑會被誤算成高熵（PR #72 實例）
  if ($0 ~ /https?:\/\//) next
  line = $0
  while (match(line, /[A-Za-z0-9_-]{24,80}/)) {
    tok = substr(line, RSTART, RLENGTH)
    line = substr(line, RSTART + RLENGTH)
    n = length(tok)
    if (n < 24 || n > 64) continue
    if (tok !~ /[A-Z]/ || tok !~ /[a-z]/ || tok !~ /[0-9]/) continue
    if (tok ~ /^[0-9a-fA-F]+$/) continue
    if (tok ~ /^(sb_publishable|omnicitadel|placeholder|example|EXAMPLE)/) continue
    split("", c); for (i = 1; i <= n; i++) c[substr(tok, i, 1)]++
    e = 0; for (k in c) { p = c[k] / n; e -= p * log(p) / log(2) }
    if (e >= 4.3) printf "%s:%d %s***(%d,e=%.2f)\n", FILENAME, FNR, substr(tok, 1, 3), n, e
  }
}