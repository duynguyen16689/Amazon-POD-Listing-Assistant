import json
import os

from PyQt6.QtWidgets import (
    QMainWindow, QWidget, QHBoxLayout, QVBoxLayout,
    QStackedWidget, QStatusBar, QLabel, QFrame, QPushButton
)
from PyQt6.QtCore import Qt, QSize
from PyQt6.QtGui import QFont, QColor

from ui.step1_data_sources import Step1DataSources
from ui.step2_setup import Step2Setup
from ui.step3_analysis import Step3Analysis
from ui.step4_listing import Step4Listing
from ui.step5_bundle_generator import Step5BundleGenerator
from ui.step6_export import Step7Export as Step6Export


CONFIG_PATH = os.path.join(os.path.dirname(__file__), "..", "config.json")


def load_config() -> dict:
    try:
        with open(CONFIG_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_config(cfg: dict):
    try:
        with open(CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(cfg, f, indent=2)
    except Exception:
        pass


class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.config = load_config()
        self.app_state = {
            "poe_rows": [],
            "scored_keywords": [],
            "rejected_keywords": [],
            "niche_rankings": [],
            "styles": [],
            "listing": {},
            "quote": "",
            "prompt_text": "",
            "bundles": [],
        }

        self.setWindowTitle("POD Listing Assistant")
        self.setMinimumSize(1280, 820)

        self.step_buttons = []

        self._build_ui()
        self._apply_style()

        self.switch_step(0)

    def _build_ui(self):
        central = QWidget()
        main_layout = QVBoxLayout(central)
        main_layout.setContentsMargins(0, 0, 0, 0)
        main_layout.setSpacing(0)

        # ── Top Bar / Stepper ───────────────────────────────────────────
        top_bar = QWidget()
        top_bar.setObjectName("top_bar")
        top_layout = QHBoxLayout(top_bar)
        top_layout.setContentsMargins(30, 15, 30, 15)
        top_layout.setSpacing(10)

        title_lbl = QLabel("🚀 POD Listing Assistant")
        title_lbl.setObjectName("app_title")
        top_layout.addWidget(title_lbl)

        top_layout.addSpacing(30)

        steps = [
            ("1", "Data Sources"),
            ("2", "Setup"),
            ("3", "Analysis"),
            ("4", "Listing"),
            ("5", "Bundle Generator"),
            ("6", "Export")
        ]

        for i, (num, name) in enumerate(steps):
            btn = QPushButton(f"{num}   {name}")
            btn.setObjectName("step_btn")
            btn.setCheckable(True)
            btn.clicked.connect(lambda checked, idx=i: self.switch_step(idx))
            self.step_buttons.append(btn)
            top_layout.addWidget(btn)

            if i < len(steps) - 1:
                arrow = QLabel("—")
                arrow.setObjectName("step_arrow")
                top_layout.addWidget(arrow)

        top_layout.addStretch()
        
        # Version label
        ver_label = QLabel("v2.0 (Web Parity)")
        ver_label.setObjectName("version_label")
        top_layout.addWidget(ver_label)

        main_layout.addWidget(top_bar)

        # ── Main panels ───────────────────────────────────────────
        self.panels = QStackedWidget()
        self.panels.setObjectName("main_panels")

        self.step1 = Step1DataSources(self.app_state, self.config, save_config)
        if hasattr(self.step1, 'go_to_analysis'):
            self.step1.go_to_analysis.connect(lambda: self.switch_step(2))
        if hasattr(self.step1, 'go_to_setup'):
            self.step1.go_to_setup.connect(lambda: self.switch_step(1))
        
        self.step2 = Step2Setup(self.app_state, self.config, save_config)
        self.step2.go_to_analysis.connect(lambda: self.switch_step(2))

        self.step3 = Step3Analysis(self.app_state, self.config)
        self.step4 = Step4Listing(self.app_state, self.config)
        self.step5 = Step5BundleGenerator(self.app_state, self.config)
        self.step6 = Step6Export(self.app_state, self.config)

        for panel in [self.step1, self.step2, self.step3, self.step4,
                      self.step5, self.step6]:
            self.panels.addWidget(panel)

        main_layout.addWidget(self.panels)
        self.setCentralWidget(central)

        # Status bar
        self.status = QStatusBar()
        self.status.showMessage("Ready — load a POE report to begin.")
        self.setStatusBar(self.status)

    def switch_step(self, index: int):
        self.panels.setCurrentIndex(index)
        step_names = [
            "Data Sources", "Setup", "Analysis", "Listing",
            "Bundle Generator", "Export"
        ]
        
        for i, btn in enumerate(self.step_buttons):
            btn.setChecked(i == index)
            
        if 0 <= index < len(step_names):
            self.status.showMessage(f"Step {index + 1}: {step_names[index]}")

    def closeEvent(self, event):
        save_config(self.config)
        super().closeEvent(event)

    def _apply_style(self):
        self.setStyleSheet("""
            QWidget#top_bar {
                background-color: #12141e;
                border-bottom: 1px solid #1e2235;
            }
            QLabel#app_title {
                color: #ffffff;
                font-size: 16px;
                font-weight: bold;
                font-family: 'Segoe UI';
            }
            QPushButton#step_btn {
                background-color: transparent;
                color: #8b93b8;
                border: none;
                padding: 6px 14px;
                font-size: 13px;
                font-weight: 600;
                font-family: 'Segoe UI';
                border-radius: 14px;
            }
            QPushButton#step_btn:hover {
                background-color: #1e2235;
                color: #c9d1f5;
            }
            QPushButton#step_btn:checked {
                background-color: #3d5afe;
                color: #ffffff;
            }
            QLabel#step_arrow {
                color: #2e3347;
                font-weight: bold;
            }
            QLabel#version_label {
                color: #454d6e;
                font-size: 12px;
                font-weight: 500;
            }
            QWidget#main_panels {
                background-color: #12141e;
            }
        """)
