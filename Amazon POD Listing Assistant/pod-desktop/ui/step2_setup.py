"""
Step 2 — Setup

Cấu hình sản phẩm, mode, niche, API key, style library, và preferred angles.
"""
import os
from PyQt6.QtWidgets import (
    QWidget, QVBoxLayout, QHBoxLayout, QLabel, QPushButton,
    QLineEdit, QComboBox, QFileDialog, QFrame,
    QGridLayout, QGroupBox, QCheckBox, QScrollArea,
)
from PyQt6.QtCore import Qt, pyqtSignal
from PyQt6.QtGui import QFont

from core.style_loader import StyleLoader


PRODUCT_TYPES = [
    ("coffee_mug", "☕ Coffee Mug"),
    ("t_shirt", "👕 T-Shirt"),
    ("poster", "🖼️ Poster"),
    ("blanket", "🛏️ Blanket"),
]

MODES = [
    ("job_title", "Job Title Mode"),
    ("name", "Name Personalization Mode"),
]

# 10 Preferred Angles — tiếng Anh (value) + tiếng Việt (label)
PREFERRED_ANGLES = [
    ("Funny / Humor",            "Hài hước / Vui nhộn"),
    ("Sarcastic / Witty",        "Mỉa nhẹ / Châm biếm thông minh"),
    ("Cute / Sweet",             "Dễ thương / Ngọt ngào"),
    ("Appreciation / Thank You", "Tri ân / Cảm ơn"),
    ("Profession Pride",         "Tự hào nghề nghiệp"),
    ("Office / Work Humor",      "Hài hước công sở"),
    ("Motivational / Inspirational", "Truyền động lực / Truyền cảm hứng"),
    ("Gift / Gifting",           "Quà tặng / Tặng quà"),
    ("Minimal / Clean",          "Tối giản / Gọn sạch"),
    ("Family / Relationship",    "Gia đình / Mối quan hệ"),
]

TONE_OF_VOICE = [
    ("balanced",     "Cân bằng"),
    ("playful",      "Vui vẻ"),
    ("warm",         "Ấm áp"),
    ("professional", "Chuyên nghiệp"),
    ("bold",         "Mạnh / nổi bật"),
]


class Step2Setup(QWidget):
    go_to_analysis = pyqtSignal()    # ⇒ Main window switches to Step 3

    def __init__(self, app_state: dict, config: dict, save_config_fn):
        super().__init__()
        self.app_state = app_state
        self.config = config
        self.save_config_fn = save_config_fn
        self.style_loader = StyleLoader()
        self._angle_checkboxes: list[tuple[str, QCheckBox]] = []   # (value, checkbox)
        self._build_ui()
        self._load_from_config()

    def _build_ui(self):
        # Outer scroll area so the whole step scrolls if screen is small
        outer = QVBoxLayout(self)
        outer.setContentsMargins(0, 0, 0, 0)

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setStyleSheet("QScrollArea { border: none; background: transparent; }")

        content = QWidget()
        content.setStyleSheet("background: transparent;")
        layout = QVBoxLayout(content)
        layout.setContentsMargins(32, 28, 32, 28)
        layout.setSpacing(16)

        # ── Header ────────────────────────────────────────────
        header = QLabel("⚙️  Setup")
        header.setFont(QFont("Segoe UI", 18, QFont.Weight.Bold))
        header.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(header)
        sub = QLabel("Cấu hình sản phẩm, mode, API key, style library và góc triển khai.")
        sub.setStyleSheet("color: #6b7399; font-size: 13px;")
        layout.addWidget(sub)
        layout.addWidget(self._divider())

        # ── Grid: core settings ───────────────────────────────
        grid = QGridLayout()
        grid.setHorizontalSpacing(24)
        grid.setVerticalSpacing(14)

        # Product type
        grid.addWidget(self._label("Product Type"), 0, 0)
        self.product_combo = QComboBox()
        for val, txt in PRODUCT_TYPES:
            self.product_combo.addItem(txt, userData=val)
        self.product_combo.setStyleSheet(self._combo_style())
        grid.addWidget(self.product_combo, 0, 1)

        # Mode
        grid.addWidget(self._label("Keyword Mode"), 1, 0)
        self.mode_combo = QComboBox()
        for val, txt in MODES:
            self.mode_combo.addItem(txt, userData=val)
        self.mode_combo.setStyleSheet(self._combo_style())
        grid.addWidget(self.mode_combo, 1, 1)

        # Niche (auto-populated from Step 1)
        grid.addWidget(self._label("Niches (từ Step 1)"), 2, 0)
        self.niche_edit = QLineEdit()
        self.niche_edit.setPlaceholderText("Tự điền sau khi chọn niche ở Step 1…")
        self.niche_edit.setReadOnly(False)
        self.niche_edit.setToolTip(
            "Danh sách các niche đã chọn từ Step 1 (Google Sheet tabs).\n"
            "Được tự động điền vào — bạn có thể chỉnh sửa nếu cần."
        )
        self.niche_edit.setStyleSheet(self._input_style())
        grid.addWidget(self.niche_edit, 2, 1)

        # Entity (single run)
        grid.addWidget(self._label("Entity (single run)"), 3, 0)
        self.entity_edit = QLineEdit()
        self.entity_edit.setPlaceholderText("vd: teacher")
        self.entity_edit.setStyleSheet(self._input_style())
        grid.addWidget(self.entity_edit, 3, 1)

        # OpenAI API Key
        grid.addWidget(self._label("OpenAI API Key"), 4, 0)
        self.api_key_edit = QLineEdit()
        self.api_key_edit.setPlaceholderText("sk-...")
        self.api_key_edit.setEchoMode(QLineEdit.EchoMode.Password)
        self.api_key_edit.setStyleSheet(self._input_style())
        grid.addWidget(self.api_key_edit, 4, 1)

        # Base URL (optional)
        grid.addWidget(self._label("API Base URL (tùy chọn)"), 5, 0)
        self.base_url_edit = QLineEdit()
        self.base_url_edit.setPlaceholderText("Để trống nếu dùng OpenAI mặc định")
        self.base_url_edit.setStyleSheet(self._input_style())
        grid.addWidget(self.base_url_edit, 5, 1)

        # Model
        grid.addWidget(self._label("Model"), 6, 0)
        self.model_edit = QLineEdit()
        self.model_edit.setPlaceholderText("gpt-5.4-mini")
        self.model_edit.setStyleSheet(self._input_style())
        grid.addWidget(self.model_edit, 6, 1)

        layout.addLayout(grid)
        layout.addWidget(self._divider())

        # ── Preferred Angles ──────────────────────────────────
        angles_group = QGroupBox("Góc triển khai ưu tiên (không bắt buộc)")
        angles_group.setStyleSheet(self._group_style())
        angles_v = QVBoxLayout(angles_group)
        angles_v.setSpacing(6)

        helper = QLabel(
            "Gợi ý hướng nội dung cho AI. Nếu không chọn, hệ thống sẽ tự suy ra từ dữ liệu."
        )
        helper.setStyleSheet("color: #6b7399; font-size: 11px;")
        helper.setWordWrap(True)
        angles_v.addWidget(helper)

        # 2-column grid of checkboxes
        angles_grid = QGridLayout()
        angles_grid.setHorizontalSpacing(24)
        angles_grid.setVerticalSpacing(6)
        self._angle_checkboxes = []
        for idx, (val, vi_label) in enumerate(PREFERRED_ANGLES):
            cb = QCheckBox(vi_label)
            cb.setStyleSheet("""
                QCheckBox {
                    color: #c9d1f5;
                    font-size: 13px;
                    font-family: 'Segoe UI';
                }
                QCheckBox::indicator {
                    width: 16px;
                    height: 16px;
                    border: 2px solid #3d5afe;
                    border-radius: 3px;
                    background: #12141e;
                }
                QCheckBox::indicator:checked {
                    background: #3d5afe;
                }
            """)
            cb.setToolTip(val)
            row_i, col_i = divmod(idx, 2)
            angles_grid.addWidget(cb, row_i, col_i)
            self._angle_checkboxes.append((val, cb))

        angles_v.addLayout(angles_grid)

        # Nút clear all / select all
        angle_btn_row = QHBoxLayout()
        btn_all = QPushButton("Chọn tất cả")
        btn_all.setFixedHeight(28)
        btn_all.setStyleSheet(self._btn_style("#546e7a"))
        btn_all.clicked.connect(lambda: self._set_all_angles(True))
        btn_none = QPushButton("Bỏ chọn tất cả")
        btn_none.setFixedHeight(28)
        btn_none.setStyleSheet(self._btn_style("#37474f"))
        btn_none.clicked.connect(lambda: self._set_all_angles(False))
        angle_btn_row.addWidget(btn_all)
        angle_btn_row.addWidget(btn_none)
        angle_btn_row.addStretch()
        angles_v.addLayout(angle_btn_row)

        layout.addWidget(angles_group)

        # ── Tone of Voice ─────────────────────────────────────
        tone_row = QHBoxLayout()
        tone_lbl = QLabel("Giọng điệu (Tone of Voice):")
        tone_lbl.setStyleSheet("color: #8b93b8; font-size: 13px;")
        tone_lbl.setFixedWidth(230)
        self.tone_combo = QComboBox()
        for val, vi_label in TONE_OF_VOICE:
            self.tone_combo.addItem(vi_label, userData=val)
        self.tone_combo.setStyleSheet(self._combo_style())
        tone_row.addWidget(tone_lbl)
        tone_row.addWidget(self.tone_combo)
        tone_row.addStretch()
        layout.addLayout(tone_row)

        layout.addWidget(self._divider())

        # ── Style Library ─────────────────────────────────────
        sl_label = QLabel("📚  Style Library")
        sl_label.setFont(QFont("Segoe UI", 13, QFont.Weight.Bold))
        sl_label.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(sl_label)

        sl_row = QHBoxLayout()
        self.style_path_label = QLabel("Đang dùng style library mặc định")
        self.style_path_label.setStyleSheet(
            "color: #8b93b8; background: #1e2235; padding: 8px 12px; "
            "border-radius: 6px; border: 1px solid #2e3347;"
        )
        btn_load_style = QPushButton("Load JSON…")
        btn_load_style.setFixedSize(120, 36)
        btn_load_style.setStyleSheet(self._btn_style("#7c4dff"))
        btn_load_style.clicked.connect(self.load_style_library)
        sl_row.addWidget(self.style_path_label)
        sl_row.addWidget(btn_load_style)
        layout.addLayout(sl_row)

        self.style_status = QLabel("")
        self.style_status.setStyleSheet("color: #00e676; font-size: 12px;")
        layout.addWidget(self.style_status)

        layout.addWidget(self._divider())

        # ── Output Directory ──────────────────────────────────
        out_label = QLabel("📁  Output Directory")
        out_label.setFont(QFont("Segoe UI", 13, QFont.Weight.Bold))
        out_label.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(out_label)

        out_row = QHBoxLayout()
        self.output_dir_edit = QLineEdit()
        self.output_dir_edit.setPlaceholderText("./output")
        self.output_dir_edit.setStyleSheet(self._input_style())
        btn_browse_out = QPushButton("Browse…")
        btn_browse_out.setFixedSize(100, 36)
        btn_browse_out.setStyleSheet(self._btn_style("#546e7a"))
        btn_browse_out.clicked.connect(self.browse_output_dir)
        out_row.addWidget(self.output_dir_edit)
        out_row.addWidget(btn_browse_out)
        layout.addLayout(out_row)

        # ── Save + Continue ──────────────────────────────────────────────
        action_row = QHBoxLayout()

        btn_save = QPushButton("💾  Lưu cài đặt")
        btn_save.setFixedHeight(42)
        btn_save.setStyleSheet(self._btn_style("#00c853"))
        btn_save.clicked.connect(self.save_settings)

        btn_continue = QPushButton("▶  Tiếp tục → Phân tích")
        btn_continue.setFixedHeight(42)
        btn_continue.setStyleSheet("""
            QPushButton {
                background: qlineargradient(x1:0,y1:0,x2:1,y2:0,
                    stop:0 #3d5afe, stop:1 #7c4dff);
                color:#fff; font-weight:bold; font-size:14px;
                border-radius:8px; border:none;
            }
            QPushButton:hover { background: #304ffe; }
        """)
        btn_continue.clicked.connect(self._save_and_continue)

        action_row.addWidget(btn_save)
        action_row.addWidget(btn_continue)
        layout.addLayout(action_row)

        self.save_status = QLabel("")
        self.save_status.setStyleSheet("color: #00e676; font-size: 12px;")
        layout.addWidget(self.save_status)

        layout.addStretch()

        scroll.setWidget(content)
        outer.addWidget(scroll)

    # ── Config loading ─────────────────────────────────────────

    def showEvent(self, event):
        """Auto-populate fields from app_state when this step is shown."""
        super().showEvent(event)
        self._sync_from_app_state()

    def _sync_from_app_state(self):
        """Pull niche/mode info from app_state (set by Step 1)."""
        # Niche: collect all fetched tab names from sheet_sources
        sources = self.app_state.get("sheet_sources", [])
        all_niches = []
        for src in sources:
            all_niches.extend(src.get("fetched_tabs", []))
        if all_niches:
            self.niche_edit.setText(", ".join(all_niches))
        
        # Mode: sync combobox from app_state
        mode = self.app_state.get("mode", "")
        if mode:
            for i, (val, _) in enumerate(MODES):
                if val == mode:
                    self.mode_combo.setCurrentIndex(i)
                    break

    def _load_from_config(self):
        self.api_key_edit.setText(self.config.get("openai_api_key", ""))
        self.base_url_edit.setText(self.config.get("openai_base_url", ""))
        self.model_edit.setText(self.config.get("openai_model", "gpt-5.4-mini"))
        self.output_dir_edit.setText(self.config.get("default_output_dir", "./output"))
        self.niche_edit.setText(self.config.get("default_niche", ""))

        mode = self.config.get("default_mode", "job_title")
        for i, (val, _) in enumerate(MODES):
            if val == mode:
                self.mode_combo.setCurrentIndex(i)

        pt = self.config.get("default_product_type", "coffee_mug")
        for i, (val, _) in enumerate(PRODUCT_TYPES):
            if val == pt:
                self.product_combo.setCurrentIndex(i)

        tone = self.config.get("default_tone", "balanced")
        for i, (val, _) in enumerate(TONE_OF_VOICE):
            if val == tone:
                self.tone_combo.setCurrentIndex(i)

        saved_angles = self.config.get("default_angles", [])
        for val, cb in self._angle_checkboxes:
            cb.setChecked(val in saved_angles)

        # Load default style library
        style_path = self.config.get("default_style_library", "")
        if not style_path or not os.path.isabs(style_path):
            default = os.path.join(os.path.dirname(__file__), "..", "data", "style-library.json")
            style_path = os.path.normpath(default)
        self._load_styles(style_path)

    # ── Style library ──────────────────────────────────────────

    def load_style_library(self):
        path, _ = QFileDialog.getOpenFileName(
            self, "Load Style Library", "", "JSON Files (*.json)"
        )
        if path:
            self._load_styles(path)

    def _load_styles(self, path: str):
        try:
            styles = self.style_loader.load(path)
            self.app_state["styles"] = styles
            names = self.style_loader.get_names(styles)
            self.style_path_label.setText(os.path.basename(path))
            self.style_status.setText(f"✓  {len(styles)} styles loaded: {', '.join(names[:3])}…")
            self.style_status.setStyleSheet("color: #00e676; font-size: 12px;")
        except Exception as e:
            self.style_status.setText(f"✗  {e}")
            self.style_status.setStyleSheet("color: #ff5252; font-size: 12px;")

    # ── Handlers ──────────────────────────────────────────────

    def browse_output_dir(self):
        path = QFileDialog.getExistingDirectory(self, "Select Output Directory")
        if path:
            self.output_dir_edit.setText(path)

    def _set_all_angles(self, checked: bool):
        for _, cb in self._angle_checkboxes:
            cb.setChecked(checked)

    def get_selected_angles(self) -> list[str]:
        return [val for val, cb in self._angle_checkboxes if cb.isChecked()]

    def save_settings(self):
        self.config["openai_api_key"] = self.api_key_edit.text().strip()
        self.config["openai_base_url"] = self.base_url_edit.text().strip()
        self.config["openai_model"] = self.model_edit.text().strip() or "gpt-5.4-mini"
        self.config["default_output_dir"] = self.output_dir_edit.text().strip() or "./output"
        self.config["default_niche"] = self.niche_edit.text().strip()
        self.config["default_mode"] = self.mode_combo.currentData()
        self.config["default_product_type"] = self.product_combo.currentData()
        self.config["default_tone"] = self.tone_combo.currentData()
        self.config["default_angles"] = self.get_selected_angles()

        # Push to app_state
        self.app_state["product_type"] = self.config["default_product_type"]
        self.app_state["mode"] = self.config["default_mode"]
        self.app_state["niche"] = self.config["default_niche"]
        self.app_state["entity"] = self.entity_edit.text().strip()
        self.app_state["angle"] = self.get_selected_angles()[0] if self.get_selected_angles() else ""
        self.app_state["selected_angles"] = self.get_selected_angles()
        self.app_state["tone"] = self.config["default_tone"]
        self.app_state["output_dir"] = self.config["default_output_dir"]

        self.save_config_fn(self.config)
        self.save_status.setText("✓  Đã lưu cài đặt.")

    def _save_and_continue(self):
        """Lưu cài đặt rồi chuyển sang Step 3 Analysis."""
        self.save_settings()
        self.go_to_analysis.emit()

    def get_current_settings(self) -> dict:
        return {
            "api_key": self.api_key_edit.text().strip(),
            "base_url": self.base_url_edit.text().strip(),
            "model": self.model_edit.text().strip() or "gpt-5.4-mini",
            "product_type": self.product_combo.currentData(),
            "mode": self.mode_combo.currentData(),
            "niche": self.niche_edit.text().strip(),
            "entity": self.entity_edit.text().strip(),
            "selected_angles": self.get_selected_angles(),
            "tone": self.tone_combo.currentData(),
            "output_dir": self.output_dir_edit.text().strip() or "./output",
        }

    # ── Style helpers ──────────────────────────────────────────

    def _label(self, text: str) -> QLabel:
        lbl = QLabel(text)
        lbl.setStyleSheet("color: #8b93b8; font-size: 13px;")
        lbl.setMinimumWidth(180)
        return lbl

    def _divider(self) -> QFrame:
        line = QFrame()
        line.setFrameShape(QFrame.Shape.HLine)
        line.setStyleSheet("color: #2e3347; background: #2e3347; max-height: 1px;")
        return line

    def _group_style(self) -> str:
        return """
            QGroupBox {
                color: #8b93b8;
                border: 1px solid #2e3347;
                border-radius: 8px;
                margin-top: 10px;
                font-size: 13px;
                font-family: 'Segoe UI';
                padding-top: 12px;
            }
            QGroupBox::title {
                subcontrol-origin: margin;
                left: 12px;
                padding: 2px 6px;
                color: #c9d1f5;
            }
        """

    def _input_style(self) -> str:
        return """
            QLineEdit {
                background-color: #1e2235;
                color: #c9d1f5;
                border: 1px solid #2e3347;
                border-radius: 6px;
                padding: 6px 10px;
                font-size: 13px;
                font-family: 'Segoe UI';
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
                padding: 6px 10px;
                font-size: 13px;
                font-family: 'Segoe UI';
                min-width: 200px;
            }
            QComboBox:focus { border-color: #3d5afe; }
            QComboBox::drop-down { border: none; }
            QComboBox QAbstractItemView {
                background-color: #1e2235;
                color: #c9d1f5;
                selection-background-color: #3d5afe;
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
                padding: 0 16px;
            }}
            QPushButton:hover {{ background-color: {color}cc; }}
            QPushButton:pressed {{ background-color: {color}99; }}
        """
