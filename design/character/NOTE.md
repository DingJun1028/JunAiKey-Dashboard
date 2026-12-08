# 角色集來源快照

本站頁面 `character/` 由 `tools/deploy.sh`（此目錄）自 `/var/minis/shared/character` 發佈；
本目錄僅保存來源檔與建置工具，供版控與回溯。素材圖（`character/assets/`）不重複存放。

- 發佈：`bash tools/deploy.sh` 後在倉根 commit/push `character/`
- 列印版：`python3 tools/build_pdf.py` → `build/character-a4.pdf`（本機建置，未入庫）
