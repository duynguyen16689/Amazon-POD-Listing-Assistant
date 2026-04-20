"""
Step 3 — Analysis

3 tabs:
  Tab 1: Phân tích từ khóa  — keyword scoring table + Priority Guide + Metric Legend
                          + 🤖 AI Niche Insights panel
  Tab 2: Amazon Research     — search phrase generator + secondary phrases + duplicate badge
  Tab 3: Spy Queue           — lưu candidate nghiên cứu (keyword, phrase, angle, trạng thái)
"""
from PyQt6.QtWidgets import (
    QWidget, QVBoxLayout, QHBoxLayout, QLabel, QPushButton,
    QTableWidget, QTableWidgetItem, QHeaderView, QFrame,
    QTabWidget, QLineEdit, QTextEdit, QComboBox,
    QScrollArea, QGroupBox, QSizePolicy, QSplitter,
)
from PyQt6.QtCore import Qt, pyqtSignal, QThread
from PyQt6.QtGui import QFont, QColor

from core.keyword_scorer import KeywordScorer
from core import ai_advisor


# ───────────────────────────────────────────────────────────
#  AIInsightsWorker
# ───────────────────────────────────────────────────────────
class AIInsightsWorker(QThread):
    finished = pyqtSignal(dict)    # {demand, angle, warnings}
    error    = pyqtSignal(str)

    def __init__(self, scored_keywords: list, config: dict):
        super().__init__()
        self.scored_keywords = scored_keywords
        self.config          = config

    def run(self):
        try:
            result = ai_advisor.analyze_niche_insights(
                self.scored_keywords, self.config
            )
            self.finished.emit(result)
        except Exception as e:
            self.error.emit(str(e))


# ─────────────────────────────────────────────────────────────
#  Priority / Legend data
# ─────────────────────────────────────────────────────────────

PRIORITY_GUIDE = [
    ("1", "Độ liên quan",  "Phải khớp product type và mode — đây là điều kiện lọc đầu tiên."),
    ("2", "Chuyển đổi",   "Tín hiệu mua mạnh nhất trong dữ liệu POE."),
    ("3", "Click",         "Cho biết từ khóa thu hút click tốt đến đâu."),
    ("4", "Volume",        "Thể hiện quy mô nhu cầu; volume cao chưa chắc là từ khóa tốt nhất."),
    ("5", "Tăng trưởng",  "Tín hiệu xu hướng — nên dùng như chỉ số phụ."),
]

POE_METRICS_LEGEND = [
    ("Search Volume",    "Lượng tìm kiếm",  "raw_poe"),
    ("Click Share",      "Tỷ lệ click",     "raw_poe"),
    ("Conversion Rate",  "Tỷ lệ chuyển đổi","raw_poe"),
    ("Growth Rate",      "Tốc độ tăng trưởng","raw_poe"),
    ("Relevance",        "Độ liên quan",    "internal"),
    ("KW Score",         "Điểm từ khóa",    "internal"),
    ("Niche Score",      "Điểm ngách",      "internal"),
    ("Trend Score",      "Điểm xu hướng",   "internal"),
]

SPY_STATUSES = ["Chưa xem", "Đang soi", "Đáng thử", "Bỏ qua"]


class Step3Analysis(QWidget):
    # Signal emitted when user sends a phrase to Step 4 listing
    send_to_listing = pyqtSignal(str)       # phrase / keyword

    def __init__(self, app_state: dict, config: dict):
        super().__init__()
        self.app_state = app_state
        self.config = config
        self.scorer = KeywordScorer()
        self._build_ui()

    def _build_ui(self):
        layout = QVBoxLayout(self)
        layout.setContentsMargins(32, 28, 32, 28)
        layout.setSpacing(16)

        # Header
        header = QLabel("🔍  Phân tích từ khóa")
        header.setFont(QFont("Segoe UI", 18, QFont.Weight.Bold))
        header.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(header)
        sub = QLabel("Xếp hạng từ khóa · Nghiên cứu Amazon · Spy Queue")
        sub.setStyleSheet("color: #6b7399; font-size: 13px;")
        layout.addWidget(sub)
        layout.addWidget(self._divider())

        # ── Tab widget ─────────────────────────────────────────
        self.tabs = QTabWidget()
        self.tabs.setStyleSheet(self._tab_style())

        self.tabs.addTab(self._build_keyword_tab(),  "📊  Từ khóa")
        self.tabs.addTab(self._build_research_tab(), "🔎  Amazon Research")
        self.tabs.addTab(self._build_spy_queue_tab(),"📌  Spy Queue")

        layout.addWidget(self.tabs)

    # ─────────────────────────────────────────────────────────
    #  Tab 1: Keyword Analysis
    # ─────────────────────────────────────────────────────────

    def _build_keyword_tab(self) -> QWidget:
        outer = QWidget()
        layout = QVBoxLayout(outer)
        layout.setContentsMargins(16, 16, 16, 16)
        layout.setSpacing(12)

        # Controls row
        ctrl_row = QHBoxLayout()
        btn_run = QPushButton("▶  Chạy phân tích")
        btn_run.setFixedHeight(40)
        btn_run.setFixedWidth(180)
        btn_run.setStyleSheet(self._btn_style("#3d5afe"))
        btn_run.clicked.connect(self.run_analysis)

        self.count_label = QLabel("")
        self.count_label.setStyleSheet("color: #6b7399; font-size: 13px;")
        ctrl_row.addWidget(btn_run)
        ctrl_row.addWidget(self.count_label)
        ctrl_row.addStretch()
        layout.addLayout(ctrl_row)

        # Stats cards (Expanded to 5)
        self.stats_row = QHBoxLayout()
        self.card_total   = self._stat_card("Tổng từ khóa", "—")
        self.card_passed  = self._stat_card("Qua bộ lọc",   "—")
        self.card_top_vol = self._stat_card("Top Volume",   "—")
        self.card_top_conv= self._stat_card("Top Conv",     "—")
        self.card_primary = self._stat_card("Từ khóa chính","—")

        self.stats_row.addWidget(self.card_total)
        self.stats_row.addWidget(self.card_passed)
        self.stats_row.addWidget(self.card_top_vol)
        self.stats_row.addWidget(self.card_top_conv)
        self.stats_row.addWidget(self.card_primary)
        self.stats_row.addStretch()
        layout.addLayout(self.stats_row)

        # ── Keyword Table Sub-Tabs ───────────────────────────────────
        self.kw_subtabs = QTabWidget()
        self.kw_subtabs.setStyleSheet("QTabWidget::pane { border: 1px solid #2e3347; border-radius: 4px; }")
        self.kw_subtabs.currentChanged.connect(self._on_kw_filter_changed)

        # Main Table
        self.table = QTableWidget()
        cols = ["#", "Từ khóa", "Role", "Độ liên quan", "Chuyển đổi", "Click", "Volume", "KW Score"]
        self.table.setColumnCount(len(cols))
        self.table.setHorizontalHeaderLabels(cols)
        self.table.horizontalHeader().setSectionResizeMode(1, QHeaderView.ResizeMode.Stretch)
        for i in [0, 2, 3, 4, 5, 6, 7]:
            self.table.horizontalHeader().setSectionResizeMode(i, QHeaderView.ResizeMode.ResizeToContents)
        self.table.setEditTriggers(QTableWidget.EditTrigger.NoEditTriggers)
        self.table.setSelectionBehavior(QTableWidget.SelectionBehavior.SelectRows)
        self.table.setAlternatingRowColors(True)
        self.table.setStyleSheet(self._table_style())

        self.kw_subtabs.addTab(self.table, "Tất cả")
        self.kw_subtabs.addTab(QWidget(), "Title")
        self.kw_subtabs.addTab(QWidget(), "Bullet")
        self.kw_subtabs.addTab(QWidget(), "Description")
        self.kw_subtabs.addTab(QWidget(), "Backend")
        self.kw_subtabs.addTab(QWidget(), "❌ Bị loại")

        layout.addWidget(self.kw_subtabs)

        # ── Niche Ranking Section ────────────────────────────────────
        niche_group = QGroupBox("🏆  Niche Opportunity Ranking  (§19)")
        niche_group.setStyleSheet(self._group_style())
        niche_v = QVBoxLayout(niche_group)

        self.niche_table = QTableWidget()
        n_cols = ["Hạng", "Tên ngách", "Sản phẩm", "Vol tổng", "Điểm cơ hội", "Từ khóa top"]
        self.niche_table.setColumnCount(len(n_cols))
        self.niche_table.setHorizontalHeaderLabels(n_cols)
        self.niche_table.horizontalHeader().setSectionResizeMode(1, QHeaderView.ResizeMode.Stretch)
        self.niche_table.horizontalHeader().setSectionResizeMode(5, QHeaderView.ResizeMode.Stretch)
        self.niche_table.setEditTriggers(QTableWidget.EditTrigger.NoEditTriggers)
        self.niche_table.setFixedHeight(200)
        self.niche_table.setStyleSheet(self._table_style())
        niche_v.addWidget(self.niche_table)

        layout.addWidget(niche_group)

        # Priority guide + metric legend (collapsible via group)
        legend_group = QGroupBox("📖  Hướng dẫn thứ tự ưu tiên & giải nghĩa chỉ số")
        legend_group.setStyleSheet(self._group_style())
        legend_v = QVBoxLayout(legend_group)

        # Note
        note = QLabel(
            "⚠  Lưu ý: các chỉ số Relevance, KW Score, Niche Score, Trend Score là điểm nội bộ "
            "do ứng dụng tính toán để hỗ trợ xếp hạng, KHÔNG phải điểm gốc từ Amazon."
        )
        note.setStyleSheet("color: #ffca28; font-size: 11px;")
        note.setWordWrap(True)
        legend_v.addWidget(note)

        # Priority guide table
        pg_table = QTableWidget(len(PRIORITY_GUIDE), 3)
        pg_table.setHorizontalHeaderLabels(["Thứ tự", "Chỉ số", "Ý nghĩa"])
        pg_table.horizontalHeader().setSectionResizeMode(2, QHeaderView.ResizeMode.Stretch)
        pg_table.setEditTriggers(QTableWidget.EditTrigger.NoEditTriggers)
        pg_table.setFixedHeight(30 + len(PRIORITY_GUIDE) * 28)
        for r, (rank, name, meaning) in enumerate(PRIORITY_GUIDE):
            pg_table.setItem(r, 0, QTableWidgetItem(rank))
            pg_table.setItem(r, 1, QTableWidgetItem(name))
            pg_table.setItem(r, 2, QTableWidgetItem(meaning))
            pg_table.item(r, 0).setTextAlignment(Qt.AlignmentFlag.AlignCenter)
        pg_table.setStyleSheet(self._table_style())
        legend_v.addWidget(pg_table)

        # Metric legend table
        ml_label = QLabel("Bảng giải nghĩa chỉ số:")
        ml_label.setStyleSheet("color: #8b93b8; font-size: 12px; margin-top: 8px;")
        legend_v.addWidget(ml_label)

        ml_table = QTableWidget(len(POE_METRICS_LEGEND), 3)
        ml_table.setHorizontalHeaderLabels(["Tên chỉ số (EN)", "Tên tiếng Việt", "Nguồn"])
        ml_table.horizontalHeader().setSectionResizeMode(1, QHeaderView.ResizeMode.Stretch)
        ml_table.setEditTriggers(QTableWidget.EditTrigger.NoEditTriggers)
        ml_table.setFixedHeight(30 + len(POE_METRICS_LEGEND) * 28)
        for r, (en, vi, source) in enumerate(POE_METRICS_LEGEND):
            ml_table.setItem(r, 0, QTableWidgetItem(en))
            ml_table.setItem(r, 1, QTableWidgetItem(vi))
            src_item = QTableWidgetItem("POE gốc" if source == "raw_poe" else "Điểm nội bộ app")
            src_item.setForeground(
                QColor("#00e676") if source == "raw_poe" else QColor("#ffca28")
            )
            ml_table.setItem(r, 2, src_item)
        ml_table.setStyleSheet(self._table_style())
        legend_v.addWidget(ml_table)

        layout.addWidget(legend_group)

        self.status_label = QLabel("")
        self.status_label.setStyleSheet("color: #00e676; font-size: 12px;")
        layout.addWidget(self.status_label)

        # ── 🤖 AI Niche Insights panel ────────────────────────────────
        ai_group = QGroupBox("🤖  AI Niche Insights  (dùng GPT phân tích niche)")
        ai_group.setStyleSheet(self._group_style())
        ai_v = QVBoxLayout(ai_group)
        ai_v.setSpacing(10)

        # Run button + status
        ai_ctrl = QHBoxLayout()
        self.btn_ai = QPushButton("✨  Phân tích AI")
        self.btn_ai.setFixedHeight(38)
        self.btn_ai.setFixedWidth(160)
        self.btn_ai.setStyleSheet("""
            QPushButton { background: qlineargradient(x1:0,y1:0,x2:1,y2:0,
                            stop:0 #7c4dff, stop:1 #3d5afe);
                          color:#fff; font-weight:bold; font-size:13px;
                          border-radius:7px; border:none; }
            QPushButton:hover   { background: #651fff; }
            QPushButton:disabled{ background:#2e3347; color:#6b7399; }
        """)
        self.btn_ai.clicked.connect(self._run_ai_insights)

        self.ai_status = QLabel("▶  Chạy phân tích từ khóa trước, rồi nhấn Phân tích AI.")
        self.ai_status.setStyleSheet("color:#6b7399; font-size:12px;")
        ai_ctrl.addWidget(self.btn_ai)
        ai_ctrl.addWidget(self.ai_status)
        ai_ctrl.addStretch()
        ai_v.addLayout(ai_ctrl)

        # 3 insight cards
        cards_row = QHBoxLayout()
        cards_row.setSpacing(12)

        def _card_widget(emoji: str, title: str, attr: str) -> QWidget:
            card = QGroupBox(f"{emoji}  {title}")
            card.setStyleSheet("""
                QGroupBox {
                    background:#1a1d2e; border:1px solid #2e3347; border-radius:8px;
                    color:#c9d1f5; font-weight:bold; font-size:12px;
                    margin-top:8px; padding-top:6px;
                }
                QGroupBox::title { subcontrol-origin:margin; left:10px; }
            """)
            v = QVBoxLayout(card)
            lbl = QLabel("—")
            lbl.setWordWrap(True)
            lbl.setStyleSheet("color:#c9d1f5; font-size:12px; line-height:1.5;")
            lbl.setAlignment(Qt.AlignmentFlag.AlignTop)
            v.addWidget(lbl)
            setattr(self, attr, lbl)
            return card

        cards_row.addWidget(_card_widget("📊", "Demand / Thị trường",   "ai_demand_lbl"))
        cards_row.addWidget(_card_widget("🎯", "Angle / Hướng triển khai", "ai_angle_lbl"))
        cards_row.addWidget(_card_widget("⚠", "Warnings / Cảnh báo",   "ai_warn_lbl"))
        ai_v.addLayout(cards_row)

        layout.addWidget(ai_group)

        return outer


    # ─────────────────────────────────────────────────────────
    #  Tab 2: Amazon Research Output
    # ─────────────────────────────────────────────────────────

    def _build_research_tab(self) -> QWidget:
        outer = QWidget()
        layout = QVBoxLayout(outer)
        layout.setContentsMargins(16, 16, 16, 16)
        layout.setSpacing(12)

        title = QLabel("🔎  Amazon Research Output")
        title.setFont(QFont("Segoe UI", 14, QFont.Weight.Bold))
        title.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(title)

        desc = QLabel(
            "Sinh cụm tìm kiếm Amazon để nghiên cứu mẫu và giá trị niche. "
            "Công thức chính: entity + product → entity + occasion + product."
        )
        desc.setStyleSheet("color: #6b7399; font-size: 12px;")
        desc.setWordWrap(True)
        layout.addWidget(desc)
        layout.addWidget(self._divider())

        # ── Primary search phrase ──────────────────────────────
        prim_group = QGroupBox("🎯  Primary Search (entity + product)")
        prim_group.setStyleSheet(self._group_style())
        prim_v = QVBoxLayout(prim_group)

        prim_info = QLabel("Cụm tìm kiếm ngắn để soi rank và listing tổng quát theo niche.")
        prim_info.setStyleSheet("color: #6b7399; font-size: 11px;")
        prim_v.addWidget(prim_info)

        self.primary_phrases = QTextEdit()
        self.primary_phrases.setReadOnly(True)
        self.primary_phrases.setFixedHeight(90)
        self.primary_phrases.setStyleSheet(self._textedit_style())
        self.primary_phrases.setPlaceholderText("Chạy phân tích ở Tab 1 trước, sau đó nhấn 'Tạo cụm tìm kiếm'.")
        prim_v.addWidget(self.primary_phrases)

        prim_btn_row = QHBoxLayout()
        btn_gen_phrases = QPushButton("⚡  Tạo cụm tìm kiếm")
        btn_gen_phrases.setFixedHeight(36)
        btn_gen_phrases.setStyleSheet(self._btn_style("#3d5afe"))
        btn_gen_phrases.clicked.connect(self._generate_phrases)

        btn_copy_primary = QPushButton("📋  Copy")
        btn_copy_primary.setFixedSize(80, 36)
        btn_copy_primary.setStyleSheet(self._btn_style("#546e7a"))
        btn_copy_primary.clicked.connect(
            lambda: self._copy_text(self.primary_phrases.toPlainText())
        )

        prim_btn_row.addWidget(btn_gen_phrases)
        prim_btn_row.addWidget(btn_copy_primary)
        prim_btn_row.addStretch()
        prim_v.addLayout(prim_btn_row)
        layout.addWidget(prim_group)

        # ── Secondary phrases ─────────────────────────────────
        sec_group = QGroupBox("📌  Secondary Phrases (mở rộng biến thể & angle)")
        sec_group.setStyleSheet(self._group_style())
        sec_v = QVBoxLayout(sec_group)

        sec_info = QLabel(
            "Cụm tìm kiếm phụ để soi buyer intent, angle (funny, gift, retirement...) và biến thể."
        )
        sec_info.setStyleSheet("color: #6b7399; font-size: 11px;")
        sec_v.addWidget(sec_info)

        self.secondary_phrases = QTextEdit()
        self.secondary_phrases.setReadOnly(True)
        self.secondary_phrases.setFixedHeight(130)
        self.secondary_phrases.setStyleSheet(self._textedit_style())
        sec_v.addWidget(self.secondary_phrases)

        sec_btn_row = QHBoxLayout()
        btn_copy_sec = QPushButton("📋  Copy")
        btn_copy_sec.setFixedSize(80, 36)
        btn_copy_sec.setStyleSheet(self._btn_style("#546e7a"))
        btn_copy_sec.clicked.connect(
            lambda: self._copy_text(self.secondary_phrases.toPlainText())
        )

        btn_add_queue = QPushButton("📌  Lưu vào Spy Queue")
        btn_add_queue.setFixedHeight(36)
        btn_add_queue.setStyleSheet(self._btn_style("#ff6d00"))
        btn_add_queue.clicked.connect(self._add_secondary_to_queue)

        sec_btn_row.addWidget(btn_copy_sec)
        sec_btn_row.addWidget(btn_add_queue)
        sec_btn_row.addStretch()
        sec_v.addLayout(sec_btn_row)
        layout.addWidget(sec_group)

        # ── Duplicate warning ─────────────────────────────────
        dup_group = QGroupBox("⚠  Duplicate Detection")
        dup_group.setStyleSheet(self._group_style())
        dup_v = QVBoxLayout(dup_group)

        dup_desc = QLabel(
            "Sellers tìm thấy với listing trùng nhau có thể đang test biến thể hoặc chiếm nhiều vị trí.\n"
            "Badge 'Duplicate' cảnh báo khi title / bullets / description quá giống nhau trong batch."
        )
        dup_desc.setStyleSheet("color: #6b7399; font-size: 11px;")
        dup_desc.setWordWrap(True)
        dup_v.addWidget(dup_desc)

        self.dup_status = QLabel("Chưa có dữ liệu — chạy Batch Scale để phát hiện duplicate.")
        self.dup_status.setStyleSheet("color: #454d6e; font-size: 12px;")
        dup_v.addWidget(self.dup_status)
        layout.addWidget(dup_group)

        self.research_status = QLabel("")
        self.research_status.setStyleSheet("color: #00e676; font-size: 12px;")
        layout.addWidget(self.research_status)

        layout.addStretch()
        return outer

    # ─────────────────────────────────────────────────────────
    #  Tab 3: Spy Queue
    # ─────────────────────────────────────────────────────────

    def _build_spy_queue_tab(self) -> QWidget:
        outer = QWidget()
        layout = QVBoxLayout(outer)
        layout.setContentsMargins(16, 16, 16, 16)
        layout.setSpacing(12)

        title = QLabel("📌  Spy Queue — Danh sách nghiên cứu")
        title.setFont(QFont("Segoe UI", 14, QFont.Weight.Bold))
        title.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(title)

        desc = QLabel(
            "Lưu các keyword / cụm phrase đáng xem trước khi sang listing. "
            "Tránh phải nhớ thủ công, tạo hàng chờ nghiên cứu có hệ thống."
        )
        desc.setStyleSheet("color: #6b7399; font-size: 12px;")
        desc.setWordWrap(True)
        layout.addWidget(desc)
        layout.addWidget(self._divider())

        # ── Add row ────────────────────────────────────────────
        add_group = QGroupBox("➕  Thêm vào Queue")
        add_group.setStyleSheet(self._group_style())
        add_v = QVBoxLayout(add_group)

        add_row1 = QHBoxLayout()
        kw_lbl = QLabel("Keyword:")
        kw_lbl.setStyleSheet("color: #8b93b8; font-size: 12px;")
        kw_lbl.setFixedWidth(100)
        self.queue_kw_edit = QLineEdit()
        self.queue_kw_edit.setPlaceholderText("teacher retirement mug…")
        self.queue_kw_edit.setStyleSheet(self._input_style())
        add_row1.addWidget(kw_lbl)
        add_row1.addWidget(self.queue_kw_edit)

        phr_lbl = QLabel("Cụm tìm kiếm:")
        phr_lbl.setStyleSheet("color: #8b93b8; font-size: 12px;")
        phr_lbl.setFixedWidth(120)
        self.queue_phrase_edit = QLineEdit()
        self.queue_phrase_edit.setPlaceholderText("teacher mug retirement…")
        self.queue_phrase_edit.setStyleSheet(self._input_style())
        add_row1.addWidget(phr_lbl)
        add_row1.addWidget(self.queue_phrase_edit)
        add_v.addLayout(add_row1)

        add_row2 = QHBoxLayout()
        angle_lbl = QLabel("Angle:")
        angle_lbl.setStyleSheet("color: #8b93b8; font-size: 12px;")
        angle_lbl.setFixedWidth(100)
        self.queue_angle_edit = QLineEdit()
        self.queue_angle_edit.setPlaceholderText("Retirement, Funny…")
        self.queue_angle_edit.setStyleSheet(self._input_style())

        note_lbl = QLabel("Note:")
        note_lbl.setStyleSheet("color: #8b93b8; font-size: 12px;")
        note_lbl.setFixedWidth(50)
        self.queue_note_edit = QLineEdit()
        self.queue_note_edit.setPlaceholderText("Ghi chú tùy ý…")
        self.queue_note_edit.setStyleSheet(self._input_style())

        btn_add = QPushButton("➕  Lưu vào Queue")
        btn_add.setFixedHeight(36)
        btn_add.setStyleSheet(self._btn_style("#ff6d00"))
        btn_add.clicked.connect(self._add_to_queue)

        add_row2.addWidget(angle_lbl)
        add_row2.addWidget(self.queue_angle_edit)
        add_row2.addWidget(note_lbl)
        add_row2.addWidget(self.queue_note_edit)
        add_row2.addWidget(btn_add)
        add_v.addLayout(add_row2)
        layout.addWidget(add_group)

        # ── Queue table ────────────────────────────────────────
        self.queue_table = QTableWidget(0, 7)
        self.queue_table.setHorizontalHeaderLabels([
            "Keyword", "Cụm tìm kiếm", "Angle", "Priority", "Note", "Trạng thái", "Actions"
        ])
        self.queue_table.horizontalHeader().setSectionResizeMode(0, QHeaderView.ResizeMode.ResizeToContents)
        self.queue_table.horizontalHeader().setSectionResizeMode(1, QHeaderView.ResizeMode.Stretch)
        self.queue_table.horizontalHeader().setSectionResizeMode(2, QHeaderView.ResizeMode.ResizeToContents)
        self.queue_table.horizontalHeader().setSectionResizeMode(3, QHeaderView.ResizeMode.ResizeToContents)
        self.queue_table.horizontalHeader().setSectionResizeMode(4, QHeaderView.ResizeMode.Stretch)
        self.queue_table.horizontalHeader().setSectionResizeMode(5, QHeaderView.ResizeMode.ResizeToContents)
        self.queue_table.horizontalHeader().setSectionResizeMode(6, QHeaderView.ResizeMode.ResizeToContents)
        self.queue_table.setEditTriggers(QTableWidget.EditTrigger.NoEditTriggers)
        self.queue_table.setSelectionBehavior(QTableWidget.SelectionBehavior.SelectRows)
        self.queue_table.setAlternatingRowColors(True)
        self.queue_table.setStyleSheet(self._table_style())
        layout.addWidget(self.queue_table)

        # ── Queue controls ─────────────────────────────────────
        ctrl_row = QHBoxLayout()

        status_label_lbl = QLabel("Đổi trạng thái:")
        status_label_lbl.setStyleSheet("color: #8b93b8; font-size: 12px;")
        self.status_combo = QComboBox()
        self.status_combo.addItems(SPY_STATUSES)
        self.status_combo.setStyleSheet(self._combo_style())
        self.status_combo.setFixedWidth(140)

        btn_change_status = QPushButton("Cập nhật")
        btn_change_status.setFixedHeight(34)
        btn_change_status.setStyleSheet(self._btn_style("#7c4dff"))
        btn_change_status.clicked.connect(self._update_queue_status)

        btn_delete = QPushButton("🗑️  Xóa")
        btn_delete.setFixedHeight(34)
        btn_delete.setStyleSheet(self._btn_style("#f44336"))
        btn_delete.clicked.connect(self._delete_queue_row)

        btn_send_listing = QPushButton("✍️  Gửi sang Step 4 Listing")
        btn_send_listing.setFixedHeight(34)
        btn_send_listing.setStyleSheet(self._btn_style("#00c853"))
        btn_send_listing.clicked.connect(self._send_to_listing)

        ctrl_row.addWidget(status_label_lbl)
        ctrl_row.addWidget(self.status_combo)
        ctrl_row.addWidget(btn_change_status)
        ctrl_row.addWidget(btn_delete)
        ctrl_row.addStretch()
        ctrl_row.addWidget(btn_send_listing)
        layout.addLayout(ctrl_row)

        self.queue_status_lbl = QLabel(f"Queue trống — thêm keyword vào để bắt đầu nghiên cứu.")
        self.queue_status_lbl.setStyleSheet("color: #454d6e; font-size: 12px;")
        layout.addWidget(self.queue_status_lbl)

        return outer

    # ─────────────────────────────────────────────────────────
    #  Lifecycle
    # ─────────────────────────────────────────────────────────

    def showEvent(self, event):
        """Automatically run analysis when the step becomes visible,
        mirroring the web app which scores keywords upon entering the screen."""
        super().showEvent(event)
        rows = self.app_state.get("poe_rows", [])
        if rows:
            self.run_analysis()

    # ─────────────────────────────────────────────────────────
    #  Analysis logic
    # ─────────────────────────────────────────────────────────

    def run_analysis(self):
        rows = self.app_state.get("poe_rows", [])
        if not rows:
            self.status_label.setText("⚠  Chưa có dữ liệu. Vào Step 1 để load dữ liệu trước.")
            self.status_label.setStyleSheet("color: #ffca28; font-size: 12px;")
            return

        mode = self.app_state.get("mode", "job_title")
        product_type = self.app_state.get("product_type", "coffee_mug")

        try:
            result = self.scorer.score_all(rows, mode, product_type)
            scored = result["scored"]
            rejected = result["rejected"]

            self.app_state["scored_keywords"] = scored
            self.app_state["rejected_keywords"] = rejected

            # Update stats
            self._update_card(self.card_total,   "Tổng từ khóa",  str(len(rows)))
            self._update_card(self.card_passed,  "Qua bộ lọc",   str(len(scored)))

            if scored:
                top_vol = max(scored, key=lambda x: x["volume_raw"])
                top_conv = max(scored, key=lambda x: x["conv_raw"])
                # Primary = first 'title' role, or just first if none
                primary = next((x for x in scored if x["role"] == "title"), scored[0])

                self._update_card(self.card_top_vol, "Top Volume", top_vol["keyword"])
                self._update_card(self.card_top_conv, "Top Conv", top_conv["keyword"])
                self._update_card(self.card_primary, "Từ khóa chính", primary["keyword"])

                # Niche ranking
                niche_rankings = self.scorer.rank_niches(scored)
                self.app_state["niche_rankings"] = niche_rankings
                self._populate_niche_table(niche_rankings)
            else:
                self._update_card(self.card_top_vol, "Top Volume", "—")
                self._update_card(self.card_top_conv, "Top Conv", "—")
                self._update_card(self.card_primary, "Từ khóa chính", "—")
                self.niche_table.setRowCount(0)

            self._populate_table(scored)  # Initial view: All
            self.kw_subtabs.setCurrentIndex(0)

            self.status_label.setText(f"✓  Phân tích xong — {len(scored)} từ khóa được xếp hạng, {len(rejected)} bị loại.")
            self.status_label.setStyleSheet("color: #00e676; font-size: 12px;")
        except Exception as e:
            self.status_label.setText(f"✗  Lỗi: {e}")
            self.status_label.setStyleSheet("color: #ff5252; font-size: 12px;")

    def _on_kw_filter_changed(self, index: int):
        scored = self.app_state.get("scored_keywords", [])
        rejected = self.app_state.get("rejected_keywords", [])

        mapping = {
            1: "title",
            2: "bullet",
            3: "description",
            4: "backend"
        }

        if index == 0:
            self._populate_table(scored)
        elif index == 5:
            self._populate_table(rejected, is_rejected=True)
        else:
            role = mapping.get(index)
            filtered = [kw for kw in scored if kw.get("role") == role]
            self._populate_table(filtered)

    def _populate_table(self, keywords: list[dict], is_rejected=False):
        self.table.setRowCount(0)
        # Columns based on view
        if is_rejected:
            cols = ["#", "Từ khóa", "Lý do loại", "Độ liên quan", "Click", "Volume"]
            self.table.setColumnCount(len(cols))
            self.table.setHorizontalHeaderLabels(cols)
        else:
            cols = ["#", "Từ khóa", "Role", "Độ liên quan", "Chuyển đổi", "Click", "Volume", "KW Score"]
            self.table.setColumnCount(len(cols))
            self.table.setHorizontalHeaderLabels(cols)

        for rank, kw in enumerate(keywords):
            row_idx = self.table.rowCount()
            self.table.insertRow(row_idx)

            if is_rejected:
                vals = [
                    str(row_idx + 1),
                    kw["keyword"],
                    kw.get("reject_reason", "Low relevance"),
                    f"{kw.get('relevance', 0):.2f}",
                    f"{kw.get('click', 0):.2f}",
                    f"{kw.get('volume', 0):.2f}"
                ]
            else:
                role = (kw.get("role") or "").upper()
                vals = [
                    str(row_idx + 1),
                    kw["keyword"],
                    role,
                    f"{kw.get('relevance', 0):.2f}",
                    f"{kw.get('conversion', 0):.2f}",
                    f"{kw.get('click', 0):.2f}",
                    f"{kw.get('volume', 0):.2f}",
                    f"{kw.get('kw_score', 0):.4f}",
                ]

            for c_idx, val in enumerate(vals):
                item = QTableWidgetItem(val)
                item.setTextAlignment(Qt.AlignmentFlag.AlignCenter)

                if not is_rejected and c_idx == 2: # Role column
                    if role == "TITLE": item.setForeground(QColor("#ffd740"))
                    elif role == "BULLET": item.setForeground(QColor("#00e676"))
                    elif role == "DESCRIPTION": item.setForeground(QColor("#40c4ff"))
                    else: item.setForeground(QColor("#b0bec5"))
                
                if not is_rejected and rank == 0 and c_idx < 2:
                     item.setForeground(QColor("#ffd740"))

                self.table.setItem(row_idx, c_idx, item)

    def _populate_niche_table(self, niches: list[dict]):
        self.niche_table.setRowCount(0)
        for i, n in enumerate(niches):
            row_idx = self.niche_table.rowCount()
            self.niche_table.insertRow(row_idx)
            vals = [
                str(i + 1),
                n["name"],
                str(n["term_count"]),
                str(int(n["total_volume"])),
                f"{n['opportunity_score']:.2f}",
                ", ".join(n["top_terms"])
            ]
            for c_idx, val in enumerate(vals):
                item = QTableWidgetItem(val)
                item.setTextAlignment(Qt.AlignmentFlag.AlignCenter)
                if i == 0:
                    item.setForeground(QColor("#ffd740"))
                self.niche_table.setItem(row_idx, c_idx, item)

    # ── AI Niche Insights ────────────────────────────────────────────

    def _run_ai_insights(self):
        """Call GPT niche analysis.
        If scoring hasn't been run yet, run it first automatically.
        """
        # Ensure scoring is done (auto-run if missing)
        scored = self.app_state.get("scored_keywords", [])
        if not scored:
            rows = self.app_state.get("poe_rows", [])
            if not rows:
                self.ai_status.setText("⚠  Chưa có dữ liệu. Vào Step 1 load dữ liệu trước.")
                self.ai_status.setStyleSheet("color:#ffca28; font-size:12px;")
                return
            self.run_analysis()          # auto-score first
            scored = self.app_state.get("scored_keywords", [])

        if not scored:
            return

        self.btn_ai.setEnabled(False)
        self.ai_status.setText("⏳  Đang gọi GPT phân tích niche…")
        self.ai_status.setStyleSheet("color:#ffca28; font-size:12px;")
        self.ai_demand_lbl.setText("…")
        self.ai_angle_lbl.setText("…")
        self.ai_warn_lbl.setText("…")

        self._ai_worker = AIInsightsWorker(scored, self.config)
        self._ai_worker.finished.connect(self._on_ai_done)
        self._ai_worker.error.connect(self._on_ai_error)
        self._ai_worker.start()

    # ─────────────────────────────────────────────────────────
    #  Amazon Research logic
    # ─────────────────────────────────────────────────────────

    def _generate_phrases(self):
        entity = self.app_state.get("entity", "").strip()
        niche = self.app_state.get("niche", "").strip()
        pt = self.app_state.get("product_type", "coffee_mug").replace("_", " ")
        pt_short = pt.split()[-1]  # "mug", "shirt", etc.
        angles = self.app_state.get("selected_angles", [])

        if not entity and not niche:
            self.research_status.setText(
                "⚠  Nhập Entity và Niche trong Setup (Step 2) trước."
            )
            self.research_status.setStyleSheet("color: #ffca28; font-size: 12px;")
            return

        term = entity or niche

        # Primary phrases: entity + product
        primary_lines = [
            f"{term} {pt_short}",
            f"{term} {pt}",
        ]
        if niche and entity:
            primary_lines.append(f"{niche} {pt_short}")

        self.primary_phrases.setPlainText("\n".join(primary_lines))

        # Secondary phrases: entity + modifier + product
        OCCASIONS = ["retirement", "birthday", "appreciation", "gift", "funny", "custom"]
        secondary_lines = []

        for occ in OCCASIONS:
            secondary_lines.append(f"{term} {occ} {pt_short}")
        # Angle-based
        for angle in angles[:4]:
            angle_kw = angle.lower().split("/")[0].strip()
            secondary_lines.append(f"{term} {angle_kw} {pt_short}")
        # Gift formulas
        secondary_lines.append(f"{term} {pt_short} gift")
        secondary_lines.append(f"{pt_short} for {term}")

        # Deduplicate
        seen = set()
        deduped = []
        for line in secondary_lines:
            if line not in seen:
                seen.add(line)
                deduped.append(line)

        self.secondary_phrases.setPlainText("\n".join(deduped))
        self.research_status.setText(
            f"✓  {len(primary_lines)} primary + {len(deduped)} secondary phrases."
        )
        self.research_status.setStyleSheet("color: #00e676; font-size: 12px;")

    def _add_secondary_to_queue(self):
        text = self.secondary_phrases.toPlainText().strip()
        if not text:
            self.research_status.setText("⚠  Tạo secondary phrases trước.")
            return
        entity = self.app_state.get("entity", "")
        for line in text.splitlines():
            line = line.strip()
            if line:
                self._insert_queue_row(entity, line, "", "1", "auto-added")
        self.tabs.setCurrentIndex(2)
        self._update_queue_status_label()

    # ─────────────────────────────────────────────────────────
    #  Spy Queue logic
    # ─────────────────────────────────────────────────────────

    def _add_to_queue(self):
        kw = self.queue_kw_edit.text().strip()
        phrase = self.queue_phrase_edit.text().strip()
        angle = self.queue_angle_edit.text().strip()
        note = self.queue_note_edit.text().strip()
        if not kw and not phrase:
            return
        self._insert_queue_row(kw, phrase, angle, "1", note)
        self.queue_kw_edit.clear()
        self.queue_phrase_edit.clear()
        self.queue_angle_edit.clear()
        self.queue_note_edit.clear()
        self._update_queue_status_label()

    def _insert_queue_row(self, kw: str, phrase: str, angle: str, priority: str, note: str):
        r = self.queue_table.rowCount()
        self.queue_table.insertRow(r)
        for col, val in enumerate([kw, phrase, angle, priority, note, "Chưa xem", ""]):
            item = QTableWidgetItem(val)
            if col == 5:
                item.setForeground(QColor("#6b7399"))
            self.queue_table.setItem(r, col, item)
        # Sync to app_state
        queue = self.app_state.setdefault("spy_queue", [])
        queue.append({"keyword": kw, "phrase": phrase, "angle": angle,
                      "priority": priority, "note": note, "status": "Chưa xem"})

    def _update_queue_status(self):
        row = self.queue_table.currentRow()
        if row < 0:
            return
        new_status = self.status_combo.currentText()
        status_item = QTableWidgetItem(new_status)
        color_map = {
            "Chưa xem": "#6b7399",
            "Đang soi":  "#ffca28",
            "Đáng thử":  "#00e676",
            "Bỏ qua":    "#ff5252",
        }
        status_item.setForeground(QColor(color_map.get(new_status, "#6b7399")))
        self.queue_table.setItem(row, 5, status_item)
        # Sync app_state
        queue = self.app_state.get("spy_queue", [])
        if row < len(queue):
            queue[row]["status"] = new_status

    def _delete_queue_row(self):
        row = self.queue_table.currentRow()
        if row < 0:
            return
        self.queue_table.removeRow(row)
        queue = self.app_state.get("spy_queue", [])
        if row < len(queue):
            queue.pop(row)
        self._update_queue_status_label()

    def _send_to_listing(self):
        row = self.queue_table.currentRow()
        if row < 0:
            return
        phrase_item = self.queue_table.item(row, 1)
        kw_item = self.queue_table.item(row, 0)
        text = (phrase_item.text() if phrase_item else "") or (kw_item.text() if kw_item else "")
        if text:
            self.app_state["queue_phrase_to_listing"] = text
            self.send_to_listing.emit(text)
            self.queue_status_lbl.setText(f"✓  Đã gửi sang Step 4: '{text}'")
            self.queue_status_lbl.setStyleSheet("color: #00e676; font-size: 12px;")

    def _update_queue_status_label(self):
        n = self.queue_table.rowCount()
        self.queue_status_lbl.setText(
            f"Queue: {n} mục." if n else "Queue trống — thêm keyword vào để bắt đầu nghiên cứu."
        )
        self.queue_status_lbl.setStyleSheet("color: #8b93b8; font-size: 12px;")

    # ─────────────────────────────────────────────────────────
    #  Stat card helpers
    # ─────────────────────────────────────────────────────────

    def _stat_card(self, title: str, value: str) -> QWidget:
        card = QFrame()
        card.setFixedSize(210, 72)
        card.setStyleSheet("""
            QFrame {
                background-color: #1e2235;
                border: 1px solid #2e3347;
                border-radius: 8px;
            }
        """)
        v = QVBoxLayout(card)
        v.setContentsMargins(12, 8, 12, 8)
        t_lbl = QLabel(title)
        t_lbl.setStyleSheet("color: #6b7399; font-size: 11px;")
        v_lbl = QLabel(value)
        v_lbl.setStyleSheet("color: #c9d1f5; font-size: 15px; font-weight: bold;")
        v.addWidget(t_lbl)
        v.addWidget(v_lbl)
        card._val_label = v_lbl
        return card

    def _update_card(self, card: QFrame, title: str, value: str):
        card._val_label.setText(value)

    # ─────────────────────────────────────────────────────────
    #  Utility
    # ─────────────────────────────────────────────────────────

    def _copy_text(self, text: str):
        from PyQt6.QtWidgets import QApplication
        QApplication.clipboard().setText(text)

    def _divider(self) -> QFrame:
        line = QFrame()
        line.setFrameShape(QFrame.Shape.HLine)
        line.setStyleSheet("color: #2e3347; background: #2e3347; max-height: 1px;")
        return line

    def _tab_style(self) -> str:
        return """
            QTabWidget::pane {
                background-color: #12141e;
                border: 1px solid #2e3347;
                border-radius: 8px;
            }
            QTabBar::tab {
                background-color: #1a1d27;
                color: #6b7399;
                padding: 8px 18px;
                border: 1px solid #2e3347;
                border-bottom: none;
                border-radius: 6px 6px 0 0;
                font-size: 13px;
                font-family: 'Segoe UI';
                margin-right: 2px;
            }
            QTabBar::tab:selected {
                background-color: #12141e;
                color: #c9d1f5;
                font-weight: bold;
                border-bottom: 2px solid #3d5afe;
            }
            QTabBar::tab:hover:!selected {
                background-color: #1e2235;
                color: #8b93b8;
            }
        """

    def _group_style(self) -> str:
        return """
            QGroupBox {
                color: #8b93b8;
                border: 1px solid #2e3347;
                border-radius: 8px;
                margin-top: 10px;
                font-size: 12px;
                font-family: 'Segoe UI';
                padding-top: 8px;
            }
            QGroupBox::title {
                subcontrol-origin: margin;
                left: 12px;
                padding: 2px 6px;
                color: #c9d1f5;
            }
        """

    def _btn_style(self, color: str) -> str:
        return f"""
            QPushButton {{
                background-color: {color};
                color: white;
                border: none;
                border-radius: 6px;
                font-size: 13px;
                font-weight: bold;
                font-family: 'Segoe UI';
                padding: 0 14px;
            }}
            QPushButton:hover {{ background-color: {color}cc; }}
            QPushButton:pressed {{ background-color: {color}99; }}
        """

    def _table_style(self) -> str:
        return """
            QTableWidget {
                background-color: #1e2235;
                color: #c9d1f5;
                border: 1px solid #2e3347;
                border-radius: 6px;
                gridline-color: #2e3347;
                font-size: 12px;
            }
            QTableWidget::item:alternate { background-color: #232740; }
            QHeaderView::section {
                background-color: #252840;
                color: #8b93b8;
                padding: 6px;
                border: none;
                font-size: 12px;
                font-weight: bold;
            }
        """

    def _textedit_style(self) -> str:
        return """
            QTextEdit {
                background-color: #1e2235;
                color: #c9d1f5;
                border: 1px solid #2e3347;
                border-radius: 6px;
                padding: 6px 10px;
                font-size: 13px;
                font-family: 'Consolas', 'Courier New';
            }
            QTextEdit:focus { border-color: #3d5afe; }
        """

    def _input_style(self) -> str:
        return """
            QLineEdit {
                background-color: #1e2235;
                color: #c9d1f5;
                border: 1px solid #2e3347;
                border-radius: 6px;
                padding: 5px 10px;
                font-size: 13px;
            }
            QLineEdit:focus { border-color: #3d5afe; }
        """

    def _combo_style(self) -> str:
        return """
            QComboBox {
                background-color: #1e2235;
                color: #c9d1f5;
                border: 1px solid #2e3347;
                border-radius: 6px;
                padding: 5px 10px;
                font-size: 13px;
            }
            QComboBox::drop-down { border: none; }
            QComboBox QAbstractItemView {
                background-color: #1e2235;
                color: #c9d1f5;
                selection-background-color: #3d5afe;
            }
        """
