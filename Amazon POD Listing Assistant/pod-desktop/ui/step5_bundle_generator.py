import os
from PyQt6.QtWidgets import (
    QWidget, QVBoxLayout, QLabel, QPushButton, QHBoxLayout,
    QScrollArea, QFrame, QLineEdit, QComboBox, QCheckBox,
    QSpinBox, QTableWidget, QHeaderView
)
from PyQt6.QtCore import Qt
from PyQt6.QtGui import QFont

class Step5BundleGenerator(QWidget):
    def __init__(self, app_state: dict, config: dict):
        super().__init__()
        self.app_state = app_state
        self.config = config
        self._build_ui()

    def _build_ui(self):
        layout = QVBoxLayout(self)
        layout.setContentsMargins(32, 28, 32, 28)
        layout.setSpacing(16)
        
        # Header
        header = QLabel("⚡ Bulk POD Bundle Generator")
        header.setFont(QFont("Segoe UI", 18, QFont.Weight.Bold))
        header.setStyleSheet("color: #c9d1f5;")
        layout.addWidget(header)
        
        desc = QLabel("Tự động sinh nội dung Listing, Quote và Prompt trên quy mô lớn.")
        desc.setStyleSheet("color: #8b93b8; font-size: 13px;")
        layout.addWidget(desc)
        
        line = QFrame()
        line.setFrameShape(QFrame.Shape.HLine)
        line.setStyleSheet("color: #2e3347; background: #2e3347; max-height: 1px;")
        layout.addWidget(line)
        
        # Config Area
        cfg_row = QHBoxLayout()
        
        # Style randomizer
        self.random_style_cb = QCheckBox("Randomize Style (từ Style Library)")
        self.random_style_cb.setStyleSheet("color: #c9d1f5; font-size: 13px;")
        cfg_row.addWidget(self.random_style_cb)
        
        cfg_row.addSpacing(20)
        
        lbl_quotes = QLabel("Số Quote Options:")
        lbl_quotes.setStyleSheet("color: #8b93b8; font-size: 13px;")
        cfg_row.addWidget(lbl_quotes)
        
        self.spin_quotes = QSpinBox()
        self.spin_quotes.setRange(3, 10)
        self.spin_quotes.setValue(5)
        self.spin_quotes.setStyleSheet("background: #1e2235; color: #c9d1f5; padding: 4px; border: 1px solid #2e3347; border-radius: 4px;")
        cfg_row.addWidget(self.spin_quotes)
        
        cfg_row.addStretch()
        layout.addLayout(cfg_row)
        
        # Action Area
        action_row = QHBoxLayout()
        btn_gen = QPushButton("🚀 Generate All Bundles")
        btn_gen.setFixedSize(200, 40)
        btn_gen.setStyleSheet("""
            QPushButton { background-color: #3d5afe; color: white; font-weight: bold; font-size: 14px; border-radius: 6px; }
            QPushButton:hover { background-color: #3d5afecc; }
        """)
        action_row.addWidget(btn_gen)
        
        self.status_lbl = QLabel("")
        self.status_lbl.setStyleSheet("color: #00e676; font-size: 13px;")
        action_row.addWidget(self.status_lbl)
        
        action_row.addStretch()
        layout.addLayout(action_row)
        
        # Table of generated output
        self.table = QTableWidget(0, 5)
        self.table.setHorizontalHeaderLabels(["Entity / Niche", "Status", "Quote", "Prompt Text", "Folder Name"])
        self.table.horizontalHeader().setSectionResizeMode(QHeaderView.ResizeMode.Stretch)
        self.table.setStyleSheet("""
            QTableWidget { background-color: #1e2235; color: #c9d1f5; border: 1px solid #2e3347; border-radius: 6px; gridline-color: #2e3347; }
            QHeaderView::section { background-color: #252840; color: #8b93b8; font-weight: bold; border: none; padding: 6px; }
        """)
        
        layout.addWidget(self.table)
