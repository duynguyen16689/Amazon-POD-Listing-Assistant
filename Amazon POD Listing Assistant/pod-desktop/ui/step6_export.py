import os
import subprocess
import sys
from PyQt6.QtWidgets import (
    QWidget, QVBoxLayout, QHBoxLayout, QLabel, QPushButton,
    QListWidget, QListWidgetItem, QFileDialog, QFrame,
    QMessageBox,
)
from PyQt6.QtCore import Qt
from PyQt6.QtGui import QFont, QColor

from core.bundle_exporter import BundleExporter


class Step7Export(QWidget):
    def __init__(self, app_state: dict, config: dict):
        super().__init__()
        self.app_state = app_state
        self.config = config
        self.exporter = BundleExporter()
        self._build_ui()

    def _build_ui(self):
        layout = QVBoxLayout(self)
        layout.setContentsMargins(32, 28, 32, 28)
        layout.setSpacing(16)

        header = QLabel("📦  Export")
        header.setFont(QFont("Segoe UI", 18, QFont.Weight.Bold))
        header.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(header)
        sub = QLabel("Export the current listing as a named bundle folder or review batch results.")
        sub.setStyleSheet("color: #6b7399; font-size: 13px;")
        layout.addWidget(sub)
        layout.addWidget(self._divider())

        # Output dir picker
        dir_row = QHBoxLayout()
        self.dir_label = QLabel("./output")
        self.dir_label.setStyleSheet(
            "color: #8b93b8; background: #1e2235; padding: 8px 12px; "
            "border-radius: 6px; border: 1px solid #2e3347;"
        )
        btn_browse = QPushButton("Browse…")
        btn_browse.setFixedSize(100, 36)
        btn_browse.setStyleSheet(self._btn_style("#546e7a"))
        btn_browse.clicked.connect(self.browse_output)
        dir_row.addWidget(QLabel("Output Dir:"))
        dir_row.addWidget(self.dir_label)
        dir_row.addWidget(btn_browse)
        layout.addLayout(dir_row)

        # Single export
        layout.addWidget(self._section_label("Export Current Listing as Bundle"))

        single_row = QHBoxLayout()
        btn_export_single = QPushButton("📦  Export Single Bundle")
        btn_export_single.setFixedHeight(42)
        btn_export_single.setStyleSheet(self._btn_style("#3d5afe"))
        btn_export_single.clicked.connect(self.export_single)

        self.single_status = QLabel("")
        self.single_status.setStyleSheet("color: #00e676; font-size: 12px;")

        single_row.addWidget(btn_export_single)
        single_row.addWidget(self.single_status)
        single_row.addStretch()
        layout.addLayout(single_row)

        layout.addWidget(self._divider())

        # Batch results list
        batch_header_row = QHBoxLayout()
        batch_lbl = self._section_label("Batch Bundle Results")
        btn_refresh = QPushButton("↻  Refresh")
        btn_refresh.setFixedSize(100, 32)
        btn_refresh.setStyleSheet(self._btn_style("#546e7a"))
        btn_refresh.clicked.connect(self.refresh_bundles)
        batch_header_row.addWidget(batch_lbl)
        batch_header_row.addStretch()
        batch_header_row.addWidget(btn_refresh)
        layout.addLayout(batch_header_row)

        self.bundle_list = QListWidget()
        self.bundle_list.setStyleSheet(self._list_style())
        self.bundle_list.itemDoubleClicked.connect(self._open_bundle_folder)
        layout.addWidget(self.bundle_list)

        # Open folder button
        action_row = QHBoxLayout()
        btn_open_dir = QPushButton("📂  Open Output Folder")
        btn_open_dir.setFixedHeight(38)
        btn_open_dir.setFixedWidth(200)
        btn_open_dir.setStyleSheet(self._btn_style("#ff6d00"))
        btn_open_dir.clicked.connect(self.open_output_folder)

        btn_open_sel = QPushButton("Open Selected Bundle")
        btn_open_sel.setFixedHeight(38)
        btn_open_sel.setFixedWidth(180)
        btn_open_sel.setStyleSheet(self._btn_style("#546e7a"))
        btn_open_sel.clicked.connect(self.open_selected_bundle)

        action_row.addWidget(btn_open_dir)
        action_row.addWidget(btn_open_sel)
        action_row.addStretch()
        layout.addLayout(action_row)

        self.status_label = QLabel("")
        self.status_label.setStyleSheet("color: #6b7399; font-size: 12px;")
        layout.addWidget(self.status_label)

        # Init
        self._update_dir_label()

    def _update_dir_label(self):
        d = self.app_state.get("output_dir") or self.config.get("default_output_dir", "./output")
        self.dir_label.setText(d)

    def browse_output(self):
        path = QFileDialog.getExistingDirectory(self, "Select Output Directory")
        if path:
            self.app_state["output_dir"] = path
            self.dir_label.setText(path)

    def export_single(self):
        listing = self.app_state.get("listing", {})
        if not listing:
            self.single_status.setText("⚠  Generate a listing in Step 4 first.")
            self.single_status.setStyleSheet("color: #ffca28; font-size: 12px;")
            return

        output_dir = self._resolve_output_dir()
        os.makedirs(output_dir, exist_ok=True)

        styles = self.app_state.get("styles", [])
        style = styles[0] if styles else {}

        meta = {
            "entity": self.app_state.get("entity", ""),
            "niche": self.app_state.get("niche", ""),
            "angle": self.app_state.get("angle", ""),
            "product_type": self.app_state.get("product_type", ""),
            "style_name": style.get("style_name", "default"),
            "mode": self.app_state.get("mode", ""),
            "tone": self.app_state.get("tone", ""),
            "selected_angles": self.app_state.get("selected_angles", []),
            "primary_keyword": self.app_state.get("keyword_map", {}).get("primary", ""),
            "selected_quote": self.app_state.get("quote", ""),
        }

        try:
            bundle_path = self.exporter.export(
                output_dir=output_dir,
                entity=self.app_state.get("entity", "entity"),
                style_name=style.get("style_name", "default"),
                listing=listing,
                quote=self.app_state.get("quote", ""),
                prompt=self.app_state.get("prompt_text", ""),
                meta=meta,
                image_path=self.app_state.get("image_to_attach", None),
            )
            # Add to bundles list
            bundles = self.app_state.setdefault("bundles", [])
            bundles.append({
                "entity": meta["entity"], "status": "✓ Done", "path": bundle_path
            })
            self.single_status.setText(f"✓  Exported: {os.path.basename(bundle_path)}")
            self.single_status.setStyleSheet("color: #00e676; font-size: 12px;")
            self.refresh_bundles()
        except Exception as e:
            self.single_status.setText(f"✗  {e}")
            self.single_status.setStyleSheet("color: #ff5252; font-size: 12px;")

    def refresh_bundles(self):
        self.bundle_list.clear()
        bundles = self.app_state.get("bundles", [])
        for b in reversed(bundles):
            status = b.get("status", "")
            entity = b.get("entity", "")
            path = b.get("path", "")
            label = f"{status}  {entity}  →  {path}"
            item = QListWidgetItem(label)
            if "✓" in status:
                item.setForeground(QColor("#00e676"))
            else:
                item.setForeground(QColor("#ff5252"))
            item.setData(Qt.ItemDataRole.UserRole, path)
            self.bundle_list.addItem(item)
        self.status_label.setText(f"{len(bundles)} bundle(s) in session.")

    def open_output_folder(self):
        d = self._resolve_output_dir()
        os.makedirs(d, exist_ok=True)
        self._open_path(d)

    def open_selected_bundle(self):
        item = self.bundle_list.currentItem()
        if item:
            path = item.data(Qt.ItemDataRole.UserRole)
            if path and os.path.isdir(path):
                self._open_path(path)

    def _open_bundle_folder(self, item: QListWidgetItem):
        path = item.data(Qt.ItemDataRole.UserRole)
        if path and os.path.isdir(path):
            self._open_path(path)

    def _open_path(self, path: str):
        if sys.platform == "win32":
            os.startfile(path)
        elif sys.platform == "darwin":
            subprocess.Popen(["open", path])
        else:
            subprocess.Popen(["xdg-open", path])

    def _resolve_output_dir(self) -> str:
        d = self.app_state.get("output_dir") or self.config.get("default_output_dir", "./output")
        if not os.path.isabs(d):
            d = os.path.join(os.path.dirname(__file__), "..", d)
        return os.path.normpath(d)

    def _section_label(self, text: str) -> QLabel:
        lbl = QLabel(text)
        lbl.setFont(QFont("Segoe UI", 12, QFont.Weight.Bold))
        lbl.setStyleSheet("color: #c9d1f5;")
        return lbl

    def _divider(self) -> QFrame:
        line = QFrame()
        line.setFrameShape(QFrame.Shape.HLine)
        line.setStyleSheet("color: #2e3347; background: #2e3347; max-height: 1px;")
        return line

    def _list_style(self) -> str:
        return """
            QListWidget {
                background-color: #1e2235;
                color: #c9d1f5;
                border: 1px solid #2e3347;
                border-radius: 6px;
                font-size: 12px;
                outline: none;
                font-family: 'Consolas', 'Courier New';
            }
            QListWidget::item { padding: 8px 12px; }
            QListWidget::item:selected { background-color: #252840; }
            QListWidget::item:hover:!selected { background-color: #1e2640; }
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
