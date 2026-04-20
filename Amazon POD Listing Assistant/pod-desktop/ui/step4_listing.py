from PyQt6.QtWidgets import (
    QWidget, QVBoxLayout, QHBoxLayout, QLabel, QPushButton,
    QTextEdit, QLineEdit, QFrame, QSplitter, QScrollArea,
    QGroupBox,
)
from PyQt6.QtCore import Qt, QThread, pyqtSignal
from PyQt6.QtGui import QFont

from core.listing_generator import ListingGenerator
from core.quote_generator import QuoteGenerator
from core.phrase_normalizer import PhraseNormalizer


class ListingWorker(QThread):
    finished = pyqtSignal(dict)
    error = pyqtSignal(str)

    def __init__(self, generator: ListingGenerator, params: dict):
        super().__init__()
        self.generator = generator
        self.params = params

    def run(self):
        try:
            result = self.generator.generate(**self.params)
            self.finished.emit(result)
        except Exception as e:
            self.error.emit(str(e))


class Step4Listing(QWidget):
    def __init__(self, app_state: dict, config: dict):
        super().__init__()
        self.app_state = app_state
        self.config = config
        self.normalizer = PhraseNormalizer()
        self._worker = None
        self._build_ui()

    def _build_ui(self):
        layout = QVBoxLayout(self)
        layout.setContentsMargins(32, 28, 32, 28)
        layout.setSpacing(16)

        # Header
        header = QLabel("✍️  Listing Generator")
        header.setFont(QFont("Segoe UI", 18, QFont.Weight.Bold))
        header.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(header)
        sub = QLabel("Generate Amazon listing: title, bullet points, description, and search terms.")
        sub.setStyleSheet("color: #6b7399; font-size: 13px;")
        layout.addWidget(sub)
        layout.addWidget(self._divider())

        # Top controls
        ctrl_row = QHBoxLayout()
        btn_generate = QPushButton("⚡  Generate Listing")
        btn_generate.setFixedHeight(40)
        btn_generate.setFixedWidth(180)
        btn_generate.setStyleSheet(self._btn_style("#3d5afe"))
        btn_generate.clicked.connect(self.generate_listing)

        btn_copy_all = QPushButton("📋  Copy All")
        btn_copy_all.setFixedHeight(40)
        btn_copy_all.setFixedWidth(120)
        btn_copy_all.setStyleSheet(self._btn_style("#546e7a"))
        btn_copy_all.clicked.connect(self.copy_all)

        self.status_label = QLabel("")
        self.status_label.setStyleSheet("color: #ffca28; font-size: 13px;")

        ctrl_row.addWidget(btn_generate)
        ctrl_row.addWidget(btn_copy_all)
        ctrl_row.addWidget(self.status_label)
        ctrl_row.addStretch()
        layout.addLayout(ctrl_row)

        # Scroll area for fields
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setStyleSheet("QScrollArea { border: none; background: transparent; }")
        content = QWidget()
        content.setStyleSheet("background: transparent;")
        content_layout = QVBoxLayout(content)
        content_layout.setSpacing(16)

        # Title
        self.title_edit, title_group = self._field_group(
            "Title", "max 200 chars", single_line=True, max_chars=200
        )
        content_layout.addWidget(title_group)

        # Bullet Points
        self.bullets_edits = []
        bullets_group = QGroupBox("Bullet Points (5)")
        bullets_group.setStyleSheet(self._group_style())
        bullets_v = QVBoxLayout(bullets_group)
        for i in range(5):
            row = QHBoxLayout()
            lbl = QLabel(f"B{i+1}")
            lbl.setFixedWidth(24)
            lbl.setStyleSheet("color: #3d5afe; font-weight: bold; font-size: 13px;")
            edit = QLineEdit()
            edit.setStyleSheet(self._input_style())
            edit.setPlaceholderText(f"Bullet point {i+1}…")
            btn_copy = QPushButton("Copy")
            btn_copy.setFixedSize(60, 32)
            btn_copy.setStyleSheet(self._btn_style("#37474f"))
            edit_ref = edit
            btn_copy.clicked.connect(lambda _, e=edit_ref: self._copy_text(e.text()))
            row.addWidget(lbl)
            row.addWidget(edit)
            row.addWidget(btn_copy)
            bullets_v.addLayout(row)
            self.bullets_edits.append(edit)
        content_layout.addWidget(bullets_group)

        # Description
        self.desc_edit, desc_group = self._field_group("Description", "2-3 paragraphs", lines=6)
        content_layout.addWidget(desc_group)

        # Search Terms
        self.search_edit, search_group = self._field_group(
            "Search Terms", "max 250 bytes", lines=3
        )
        content_layout.addWidget(search_group)

        scroll.setWidget(content)
        layout.addWidget(scroll)

    def generate_listing(self):
        scored = self.app_state.get("scored_keywords", [])
        if not scored:
            self.status_label.setText("⚠  Chạy 'Phân tích từ khóa' ở Step 3 trước.")
            self.status_label.setStyleSheet("color: #ffca28; font-size: 13px;")
            return

        # Extract primary (Title role) and supporting (Bullet role)
        primary = next((kw["keyword"] for kw in scored if kw.get("role") == "title"), scored[0]["keyword"])
        supporting = [kw["keyword"] for kw in scored if kw.get("role") == "bullet"]
        if not supporting:
            supporting = [kw["keyword"] for kw in scored[1:6]]

        api_key = self.config.get("openai_api_key", "")
        if not api_key:
            self.status_label.setText("⚠  Set OpenAI API Key in Setup (Step 2).")
            self.status_label.setStyleSheet("color: #ff5252; font-size: 13px;")
            return

        self.status_label.setText("⏳  Generating…")
        self.status_label.setStyleSheet("color: #ffca28; font-size: 13px;")

        gen = ListingGenerator(
            api_key=api_key,
            base_url=self.config.get("openai_base_url") or None,
            model=self.config.get("openai_model", "gpt-5.4-mini"),
        )

        params = {
            "entity": self.app_state.get("entity", ""),
            "niche": self.app_state.get("niche", ""),
            "angle": self.app_state.get("angle", ""),
            "product_type": self.app_state.get("product_type", "coffee_mug"),
            "primary_keyword": primary,
            "supporting_keywords": supporting,
            "quote": self.app_state.get("quote", ""),
            "tone": self.app_state.get("tone", "balanced"),
            "selected_angles": self.app_state.get("selected_angles", []),
        }

        self._worker = ListingWorker(gen, params)
        self._worker.finished.connect(self._on_listing_done)
        self._worker.error.connect(self._on_listing_error)
        self._worker.start()

    def _on_listing_done(self, listing: dict):
        pt = self.app_state.get("product_type", "mug").replace("_", " ")
        listing = self.normalizer.clean_listing(listing, pt.split()[0] if pt else "mug")
        self.app_state["listing"] = listing
        self._populate_fields(listing)
        self.status_label.setText("✓  Listing generated!")
        self.status_label.setStyleSheet("color: #00e676; font-size: 13px;")

    def _on_listing_error(self, err: str):
        self.status_label.setText(f"✗  {err}")
        self.status_label.setStyleSheet("color: #ff5252; font-size: 13px;")

    def _populate_fields(self, listing: dict):
        self.title_edit.setText(listing.get("title", ""))
        bullets = listing.get("bullet_points", [])
        for i, edit in enumerate(self.bullets_edits):
            edit.setText(bullets[i] if i < len(bullets) else "")
        desc = listing.get("description", "")
        self.desc_edit.setPlainText(desc if isinstance(desc, str) else "\n".join(desc))
        self.search_edit.setPlainText(listing.get("search_terms", ""))

    def copy_all(self):
        lines = [
            "=== TITLE ===",
            self.title_edit.text(),
            "",
            "=== BULLET POINTS ===",
        ]
        for i, e in enumerate(self.bullets_edits):
            lines.append(f"• {e.text()}")
        lines += ["", "=== DESCRIPTION ===", self.desc_edit.toPlainText(),
                  "", "=== SEARCH TERMS ===", self.search_edit.toPlainText()]
        from PyQt6.QtWidgets import QApplication
        QApplication.clipboard().setText("\n".join(lines))

    def _copy_text(self, text: str):
        from PyQt6.QtWidgets import QApplication
        QApplication.clipboard().setText(text)

    def _field_group(self, title: str, hint: str, single_line=False, lines=3, max_chars=None):
        group = QGroupBox(f"{title}  ({hint})")
        group.setStyleSheet(self._group_style())
        v = QVBoxLayout(group)

        if single_line:
            edit = QLineEdit()
            edit.setStyleSheet(self._input_style())
            edit.setPlaceholderText(f"Your {title.lower()} here…")
            row = QHBoxLayout()
            row.addWidget(edit)
            btn = QPushButton("Copy")
            btn.setFixedSize(60, 32)
            btn.setStyleSheet(self._btn_style("#37474f"))
            btn.clicked.connect(lambda: self._copy_text(edit.text()))
            row.addWidget(btn)
            v.addLayout(row)
            if max_chars:
                counter = QLabel(f"0 / {max_chars} chars")
                counter.setStyleSheet("color: #6b7399; font-size: 11px;")
                v.addWidget(counter)
                edit.textChanged.connect(
                    lambda t: counter.setText(f"{len(t)} / {max_chars} chars")
                )
            return edit, group
        else:
            edit = QTextEdit()
            edit.setStyleSheet(self._textedit_style())
            edit.setFixedHeight(lines * 28)
            row = QHBoxLayout()
            row.addWidget(edit)
            btn = QPushButton("Copy")
            btn.setFixedSize(60, 32)
            btn.setStyleSheet(self._btn_style("#37474f"))
            btn.clicked.connect(lambda: self._copy_text(edit.toPlainText()))
            row.addWidget(btn)
            v.addLayout(row)
            return edit, group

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
                font-size: 12px;
                font-family: 'Segoe UI';
                padding-top: 8px;
            }
            QGroupBox::title {
                subcontrol-origin: margin;
                left: 12px;
                padding: 2px 6px;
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
            }
            QLineEdit:focus { border-color: #3d5afe; }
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
            }
            QTextEdit:focus { border-color: #3d5afe; }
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
            }}
            QPushButton:hover {{ background-color: {color}cc; }}
            QPushButton:pressed {{ background-color: {color}99; }}
        """
