import sys
import os

# Ensure pod-desktop dir is on the Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from PyQt6.QtWidgets import QApplication
from PyQt6.QtGui import QFont

def main():
    app = QApplication(sys.argv)

    # Set global font
    font = QFont("Segoe UI", 10)
    app.setFont(font)

    # Apply dark theme — try qdarktheme first, fall back to manual palette
    try:
        import qdarktheme
        qdarktheme.setup_theme("dark")
    except Exception:
        _apply_manual_dark(app)

    from ui.main_window import MainWindow
    window = MainWindow()
    window.show()
    sys.exit(app.exec())


def _apply_manual_dark(app: QApplication):
    """Fallback dark palette if qdarktheme is not available."""
    from PyQt6.QtGui import QPalette, QColor
    from PyQt6.QtCore import Qt

    palette = QPalette()
    bg = QColor("#12141e")
    bg2 = QColor("#1e2235")
    text = QColor("#c9d1f5")
    accent = QColor("#3d5afe")
    disabled = QColor("#454d6e")

    palette.setColor(QPalette.ColorRole.Window, bg)
    palette.setColor(QPalette.ColorRole.WindowText, text)
    palette.setColor(QPalette.ColorRole.Base, bg2)
    palette.setColor(QPalette.ColorRole.AlternateBase, QColor("#232740"))
    palette.setColor(QPalette.ColorRole.ToolTipBase, bg2)
    palette.setColor(QPalette.ColorRole.ToolTipText, text)
    palette.setColor(QPalette.ColorRole.Text, text)
    palette.setColor(QPalette.ColorRole.Button, bg2)
    palette.setColor(QPalette.ColorRole.ButtonText, text)
    palette.setColor(QPalette.ColorRole.BrightText, QColor("white"))
    palette.setColor(QPalette.ColorRole.Link, accent)
    palette.setColor(QPalette.ColorRole.Highlight, accent)
    palette.setColor(QPalette.ColorRole.HighlightedText, QColor("white"))
    palette.setColor(QPalette.ColorGroup.Disabled, QPalette.ColorRole.Text, disabled)
    palette.setColor(QPalette.ColorGroup.Disabled, QPalette.ColorRole.ButtonText, disabled)

    app.setPalette(palette)
    app.setStyleSheet("""
        QToolTip {
            color: #c9d1f5;
            background-color: #1e2235;
            border: 1px solid #2e3347;
        }
    """)


if __name__ == "__main__":
    main()
