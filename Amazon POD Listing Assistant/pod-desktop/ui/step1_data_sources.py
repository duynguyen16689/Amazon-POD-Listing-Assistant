"""
Step 1 — Data Sources

Architecture:
- 2 tab cố định: "Data JobTitle" và "Data Name"
- User có thể Add Tab mới, đặt tên tab tùy ý
- Trong mỗi tab: nhập Google Sheet URL → Load → fetch danh sách sheet tabs (customer needs)
- Multi-select các customer needs trong từng tab
- Nút "Fetch Gộp & Tiếp Tục" → gom tất cả niches đã chọn từ mọi tab → Step 2
"""

from PyQt6.QtWidgets import (
    QWidget, QVBoxLayout, QHBoxLayout, QLabel, QPushButton,
    QFrame, QLineEdit, QTabWidget, QListWidget, QListWidgetItem,
    QProgressBar, QListView, QAbstractItemView, QDialog,
    QDialogButtonBox, QInputDialog
)
from PyQt6.QtCore import Qt, QThread, pyqtSignal, QSize
from PyQt6.QtGui import QFont

from core.google_sheets_loader import (
    extract_sheet_id, extract_gid_from_url,
    get_sheet_tabs, fetch_sheet_as_csv, csv_text_to_records,
)


# ─────────────────────────────────────────────────────────────
#  Workers
# ─────────────────────────────────────────────────────────────

class TabsLoaderWorker(QThread):
    finished = pyqtSignal(list)   # list of {"name": str, "gid": str}
    error    = pyqtSignal(str)

    def __init__(self, sheet_id: str, api_key: str = "", hint_gid: str = ""):
        super().__init__()
        self.sheet_id = sheet_id
        self.api_key  = api_key
        self.hint_gid = hint_gid

    def run(self):
        try:
            tabs = get_sheet_tabs(self.sheet_id, api_key=self.api_key, hint_gid=self.hint_gid)
            self.finished.emit(tabs)
        except Exception as e:
            self.error.emit(str(e))


class BatchFetchWorker(QThread):
    progress = pyqtSignal(str)
    finished = pyqtSignal(list, list)   # (all_rows, source_summaries)
    error    = pyqtSignal(str)

    def __init__(self, jobs: list[dict]):
        # jobs: [{"sheet_id", "url", "tab_label", "tabs": [{"name","gid"}]}]
        super().__init__()
        self.jobs = jobs

    def run(self):
        all_rows   = []
        summaries  = []
        try:
            for job in self.jobs:
                fetched_names = []
                for t in job["tabs"]:
                    self.progress.emit(f"⏳ Đang tải niche: {t['name']}…")
                    csv_text = fetch_sheet_as_csv(job["sheet_id"], t["gid"])
                    rows = csv_text_to_records(csv_text)
                    all_rows.extend(rows)
                    fetched_names.append(t["name"])
                summaries.append({
                    "url":          job["url"],
                    "tab_label":    job["tab_label"],
                    "fetched_tabs": fetched_names,
                    "row_count":    len(all_rows),
                })
            self.finished.emit(all_rows, summaries)
        except Exception as e:
            self.error.emit(str(e))


# ─────────────────────────────────────────────────────────────
#  DataSheetTab  (1 tab con)
# ─────────────────────────────────────────────────────────────

class DataSheetTab(QWidget):
    selection_changed = pyqtSignal()

    def __init__(self, config: dict, tab_label: str = "", config_key: str = "",
                 save_fn=None, on_delete=None):
        super().__init__()
        self.config     = config
        self.tab_label  = tab_label
        self.config_key = config_key
        self.save_fn    = save_fn      # callable() — persist config to disk
        self.on_delete  = on_delete    # callable() — remove this tab from parent
        self._sheet_id  = ""
        self._loader    = None
        self._build_ui()

    def _build_ui(self):
        root = QVBoxLayout(self)
        root.setContentsMargins(24, 20, 24, 16)
        root.setSpacing(14)

        # ── URL row ──────────────────────────────────────────
        url_row = QHBoxLayout()

        self.url_edit = QLineEdit()
        self.url_edit.setPlaceholderText("Dán URL Google Sheet…")
        self.url_edit.setStyleSheet("""
            QLineEdit {
                background: #1a1d2e; color: #c9d1f5;
                border: 1px solid #2e3347; border-radius: 7px;
                padding: 10px 14px; font-size: 13px;
            }
            QLineEdit:focus { border-color: #3d5afe; }
        """)

        btn_load = QPushButton("🔍 Load Niches")
        btn_load.setFixedSize(140, 44)
        btn_load.setStyleSheet("""
            QPushButton { background:#7c4dff; color:#fff; font-weight:bold;
                          font-size:13px; border-radius:7px; border:none; }
            QPushButton:hover  { background:#651fff; }
            QPushButton:pressed{ background:#6200ea; }
        """)
        btn_load.clicked.connect(self._load_tabs)

        url_row.addWidget(self.url_edit)
        url_row.addWidget(btn_load)

        # Nút xóa tab — chỉ hiển thị nếu có callback on_delete (tab custom)
        if self.on_delete:
            btn_del = QPushButton("🗑 Xóa tab")
            btn_del.setFixedSize(100, 44)
            btn_del.setStyleSheet("""
                QPushButton { background:#c62828; color:#fff; font-weight:bold;
                              font-size:12px; border-radius:7px; border:none; }
                QPushButton:hover { background:#e53935; }
            """)
            btn_del.clicked.connect(self.on_delete)
            url_row.addWidget(btn_del)

        root.addLayout(url_row)

        # ── Progress bar ──────────────────────────────────────
        self.prog_bar = QProgressBar()
        self.prog_bar.setFixedHeight(4)
        self.prog_bar.setTextVisible(False)
        self.prog_bar.setRange(0, 0)
        self.prog_bar.hide()
        self.prog_bar.setStyleSheet("""
            QProgressBar { background:#1e2235; border:none; border-radius:2px; }
            QProgressBar::chunk { background:#00e676; border-radius:2px; }
        """)
        root.addWidget(self.prog_bar)

        # ── Status label ──────────────────────────────────────
        self.status_lbl = QLabel()
        self.status_lbl.setStyleSheet("color:#8b93b8; font-size:12px;")
        root.addWidget(self.status_lbl)

        # ── Niche grid (multi-select) ─────────────────────────
        hint = QLabel("👆 Click để chọn / bỏ chọn Customer Need:")
        hint.setStyleSheet("color:#6b7399; font-size:12px;")
        root.addWidget(hint)

        self.niche_list = QListWidget()
        self.niche_list.setSelectionMode(QAbstractItemView.SelectionMode.MultiSelection)
        self.niche_list.setViewMode(QListView.ViewMode.IconMode)
        self.niche_list.setFlow(QListView.Flow.LeftToRight)
        self.niche_list.setWrapping(True)
        self.niche_list.setResizeMode(QListView.ResizeMode.Adjust)
        self.niche_list.setSpacing(10)
        self.niche_list.setStyleSheet("""
            QListWidget {
                background: transparent; border: none; outline: none;
            }
            QListWidget::item {
                background: #1e2235; border: 1px solid #2e3347; border-radius: 8px;
                color: #c9d1f5; font-size: 13px; font-weight: 600;
                padding: 12px 16px; min-width: 140px; text-align: center;
            }
            QListWidget::item:hover    { border-color:#3d5afe; background:#252a3d; }
            QListWidget::item:selected { background:#3d5afe;   color:#fff; border-color:#7c4dff; }
        """)
        self.niche_list.itemSelectionChanged.connect(self.selection_changed.emit)
        root.addWidget(self.niche_list, 1)

    # ── internal ─────────────────────────────────────────────

    def _load_tabs(self):
        url = self.url_edit.text().strip()
        sheet_id = extract_sheet_id(url)
        if not sheet_id:
            self._set_status("⚠ URL không hợp lệ!", "#ff5252")
            return
        self._sheet_id = sheet_id
        self.niche_list.clear()
        self.prog_bar.show()
        self._set_status("⏳ Đang tải danh sách Niches…", "#ffca28")

        # Lưu URL vào config ngay lập tức
        if self.config_key:
            self.config[self.config_key] = url
            if self.save_fn:
                self.save_fn(self.config)

        api_key  = self.config.get("google_api_key", "")
        hint_gid = extract_gid_from_url(url) or ""
        self._loader = TabsLoaderWorker(sheet_id, api_key=api_key, hint_gid=hint_gid)
        self._loader.finished.connect(self._on_tabs_loaded)
        self._loader.error.connect(self._on_tabs_error)
        self._loader.start()

    def _on_tabs_loaded(self, tabs: list):
        self.prog_bar.hide()
        if not tabs:
            self._set_status("⚠ Không tìm thấy tab nào!", "#ff5252")
            return
        self._set_status(f"✓ {len(tabs)} niches — chọn một hoặc nhiều ô bên dưới.", "#00e676")
        self.niche_list.clear()
        for t in tabs:
            item = QListWidgetItem(t["name"])
            item.setData(Qt.ItemDataRole.UserRole, t["gid"])
            item.setTextAlignment(Qt.AlignmentFlag.AlignCenter)
            item.setSizeHint(QSize(170, 54))
            self.niche_list.addItem(item)
        self.selection_changed.emit()

    def _on_tabs_error(self, err: str):
        self.prog_bar.hide()
        self._set_status(f"✗ Lỗi: {err}", "#ff5252")

    def _set_status(self, msg: str, color: str = "#8b93b8"):
        self.status_lbl.setText(msg)
        self.status_lbl.setStyleSheet(f"color:{color}; font-size:12px;")

    # ── public ───────────────────────────────────────────────

    def selected_count(self) -> int:
        return len(self.niche_list.selectedItems())

    def get_job(self) -> dict | None:
        """Return batch-fetch job dict if any niches selected, else None."""
        items = self.niche_list.selectedItems()
        if not items or not self._sheet_id:
            return None
        return {
            "sheet_id":  self._sheet_id,
            "url":       self.url_edit.text().strip(),
            "tab_label": self.tab_label,
            "tabs": [
                {"name": it.text(), "gid": it.data(Qt.ItemDataRole.UserRole)}
                for it in items
            ],
        }


# ─────────────────────────────────────────────────────────────
#  Step1DataSources
# ─────────────────────────────────────────────────────────────

class Step1DataSources(QWidget):
    go_to_setup = pyqtSignal()

    TAB_STYLE = """
        QTabWidget::pane {
            background: #12141e;
            border: 1px solid #2e3347;
            border-radius: 0 8px 8px 8px;
        }
        QTabBar::tab {
            background: #1a1d2e; color: #6b7399;
            padding: 10px 28px;
            border: 1px solid #2e3347;
            border-bottom: none;
            border-radius: 8px 8px 0 0;
            font-size: 13px; font-weight: 600;
            margin-right: 3px;
        }
        QTabBar::tab:selected  { background:#3d5afe; color:#fff; }
        QTabBar::tab:hover:!selected { background:#252a3d; color:#c9d1f5; }
        QTabBar::close-button {
            subcontrol-position: right;
            border-radius: 4px;
            margin: 3px;
        }
    """

    def __init__(self, app_state: dict, config: dict, save_config_fn=None):
        super().__init__()
        self.app_state       = app_state
        self.config          = config
        self.save_config_fn  = save_config_fn
        self._fetch_worker   = None
        self._build_ui()

    # ── build ─────────────────────────────────────────────────

    def _build_ui(self):
        root = QVBoxLayout(self)
        root.setContentsMargins(32, 28, 32, 20)
        root.setSpacing(16)

        # Header
        title = QLabel("📂  Select Data Source")
        title.setFont(QFont("Segoe UI", 18, QFont.Weight.Bold))
        title.setStyleSheet("color:#c9d1f5;")
        root.addWidget(title)

        sub = QLabel(
            "Nhập URL Google Sheet, load danh sách niches, "
            "chọn một hoặc nhiều Customer Need, rồi nhấn Fetch & Tiếp Tục."
        )
        sub.setStyleSheet("color:#6b7399; font-size:13px;")
        root.addWidget(sub)

        div = QFrame()
        div.setFrameShape(QFrame.Shape.HLine)
        div.setStyleSheet("color:#2e3347; background:#2e3347; max-height:1px;")
        root.addWidget(div)

        # Tab widget
        self.tab_widget = QTabWidget()
        self.tab_widget.setTabsClosable(True)
        self.tab_widget.setStyleSheet(self.TAB_STYLE)
        self.tab_widget.tabCloseRequested.connect(self._close_tab)

        # Nút Add Tab (góc trên phải)
        btn_add = QPushButton("＋ Add Tab")
        btn_add.setStyleSheet("""
            QPushButton { background:#37474f; color:#fff; font-weight:bold;
                          border-radius:6px; padding:8px 16px; font-size:12px; }
            QPushButton:hover { background:#546e7a; }
        """)
        btn_add.clicked.connect(self._add_custom_tab)
        self.tab_widget.setCornerWidget(btn_add, Qt.Corner.TopRightCorner)

        root.addWidget(self.tab_widget, 1)

        # Bottom bar
        bot = QHBoxLayout()
        self.lbl_count = QLabel("Đã chọn: 0 niches")
        self.lbl_count.setStyleSheet(
            "color:#8b93b8; font-size:14px; font-weight:600;"
        )

        self.lbl_progress = QLabel("")
        self.lbl_progress.setStyleSheet("color:#ffca28; font-size:13px;")

        self.btn_fetch = QPushButton("🚀 Fetch Gộp & Tiếp Tục  ➔")
        self.btn_fetch.setFixedSize(230, 50)
        self.btn_fetch.setEnabled(False)
        self.btn_fetch.setStyleSheet("""
            QPushButton {
                background:#00c853; color:#fff; font-weight:bold;
                font-size:14px; border-radius:8px; border:none;
            }
            QPushButton:hover    { background:#00e676; }
            QPushButton:disabled { background:#2e3347; color:#6b7399; }
        """)
        self.btn_fetch.clicked.connect(self._fetch_and_continue)

        bot.addWidget(self.lbl_count)
        bot.addStretch()
        bot.addWidget(self.lbl_progress)
        bot.addWidget(self.btn_fetch)
        root.addLayout(bot)

        # Add 2 tabs cố định
        self._add_fixed_tab("👤  Data JobTitle",  "job_title_sheet_url")
        self._add_fixed_tab("📝  Data Name",       "name_sheet_url")

    # ── tab management ────────────────────────────────────────

    def _add_fixed_tab(self, label: str, config_url_key: str):
        url    = self.config.get(config_url_key, "")
        widget = DataSheetTab(
            config=self.config, tab_label=label,
            config_key=config_url_key,
            save_fn=self.save_config_fn
        )
        widget.url_edit.setText(url)
        widget.selection_changed.connect(self._update_count)
        idx = self.tab_widget.addTab(widget, label)
        # Ẩn nút close cho 2 tab cố định
        close_btn = self.tab_widget.tabBar().tabButton(
            idx, self.tab_widget.tabBar().ButtonPosition.RightSide
        )
        if close_btn:
            close_btn.hide()
        if url:
            widget._load_tabs()

    def _add_custom_tab(self):
        name, ok = QInputDialog.getText(
            self, "Tên Tab Mới", "Nhập tên tab:",
            text="Data Mới"
        )
        if not ok or not name.strip():
            return
        name = name.strip()
        
        # Dùng closure để nút xóa biết index mình ở đâu
        widget_ref = [None]
        
        def delete_this_tab():
            w = widget_ref[0]
            if w:
                idx = self.tab_widget.indexOf(w)
                if idx >= 2:  # safety check
                    self.tab_widget.removeTab(idx)
                    w.deleteLater()
                    self._update_count()

        widget = DataSheetTab(
            config=self.config, tab_label=name,
            save_fn=self.save_config_fn,
            on_delete=delete_this_tab
        )
        widget_ref[0] = widget
        widget.selection_changed.connect(self._update_count)
        self.tab_widget.addTab(widget, name)
        self.tab_widget.setCurrentWidget(widget)
        self._ensure_close_buttons_visible()

    def _close_tab(self, index: int):
        # Chỉ cho phép đóng tab custom do user thêm (index >= 2)
        if index < 2:
            return   # 2 tab cố định không được xóa
        w = self.tab_widget.widget(index)
        self.tab_widget.removeTab(index)
        if w:
            w.deleteLater()
        self._update_count()

    def _ensure_close_buttons_visible(self):
        """Hide close buttons for first 2 fixed tabs, show for rest."""
        bar = self.tab_widget.tabBar()
        for i in range(self.tab_widget.count()):
            btn = bar.tabButton(i, bar.ButtonPosition.RightSide)
            if btn:
                btn.setVisible(i >= 2)

    # ── selection count ───────────────────────────────────────

    def _update_count(self):
        total = 0
        for i in range(self.tab_widget.count()):
            w = self.tab_widget.widget(i)
            if isinstance(w, DataSheetTab):
                total += w.selected_count()
        self.lbl_count.setText(f"Đã chọn: {total} niches")
        self.btn_fetch.setEnabled(total > 0)

    # ── fetch ─────────────────────────────────────────────────

    def _fetch_and_continue(self):
        jobs = []
        for i in range(self.tab_widget.count()):
            w = self.tab_widget.widget(i)
            if isinstance(w, DataSheetTab):
                job = w.get_job()
                if job:
                    jobs.append(job)
        if not jobs:
            return

        self.btn_fetch.setEnabled(False)
        self.tab_widget.setEnabled(False)
        self.lbl_progress.setText("⏳ Đang fetch…")

        self._fetch_worker = BatchFetchWorker(jobs)
        self._fetch_worker.progress.connect(self.lbl_progress.setText)
        self._fetch_worker.finished.connect(self._on_fetch_done)
        self._fetch_worker.error.connect(self._on_fetch_error)
        self._fetch_worker.start()

    def _on_fetch_done(self, rows: list, summaries: list):
        self.btn_fetch.setEnabled(True)
        self.tab_widget.setEnabled(True)

        self.app_state["poe_rows"]      = rows
        self.app_state["sheet_sources"] = summaries
        if summaries and summaries[0]["fetched_tabs"]:
            self.app_state["niche"] = summaries[0]["fetched_tabs"][0]

        # infer mode from first tab label
        first_label = summaries[0].get("tab_label", "").lower() if summaries else ""
        self.app_state["mode"] = "job_title" if "job" in first_label else "name"

        self.lbl_progress.setText(f"✓ Đã nạp {len(rows)} dòng. Đang chuyển tiếp…")
        self.lbl_progress.setStyleSheet("color:#00e676; font-size:13px;")
        self.go_to_setup.emit()

    def _on_fetch_error(self, err: str):
        self.btn_fetch.setEnabled(True)
        self.tab_widget.setEnabled(True)
        self.lbl_progress.setText(f"✗ Lỗi: {err}")
        self.lbl_progress.setStyleSheet("color:#ff5252; font-size:13px;")
