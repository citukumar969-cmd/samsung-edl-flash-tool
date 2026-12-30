"""
main_window.py — SAMSUNG EDL FLASH TOOL v4.2 (Qualcomm 9008)
PySide6 Fluent Dark Desktop Utility (PyInstaller-compatible)
"""
from __future__ import annotations

import sys
from pathlib import Path
from PySide6.QtCore import QThread, Signal
from PySide6.QtWidgets import (
    QApplication,
    QCheckBox,
    QComboBox,
    QFileDialog,
    QHBoxLayout,
    QLabel,
    QLineEdit,
    QMainWindow,
    QMessageBox,
    QProgressBar,
    QPushButton,
    QTabWidget,
    QTextEdit,
    QVBoxLayout,
    QWidget,
)

from edl_controller import EDLController, load_model_config, resource_path


class EDLWorker(QThread):
    log_signal = Signal(str, str, str)
    progress_signal = Signal(int, int, float, str)
    finished_signal = Signal(bool)

    def __init__(self, controller: EDLController, task_fn):
        super().__init__()
        self.controller = controller
        self.task_fn = task_fn

    def run(self) -> None:
        try:
            ok = bool(self.task_fn(self.controller))
            self.finished_signal.emit(ok)
        except Exception as exc:
            self.log_signal.emit("SYS", "ERROR", str(exc))
            self.finished_signal.emit(False)


class MainWindow(QMainWindow):
    def __init__(self) -> None:
        super().__init__()
        self.setWindowTitle("SAMSUNG EDL FLASH TOOL v4.2 (Qualcomm 9008)")
        self.resize(1380, 860)

        models_file: Path = resource_path("models.json")
        if not models_file.exists():
            QMessageBox.critical(
                self,
                "Missing Configuration",
                f"Could not locate bundled models.json at:\n{models_file}",
            )
            self.models = []
        else:
            self.models = load_model_config(str(models_file))["models"]

        self.controller = EDLController(
            dry_run=True,
            on_log=self._append_log,
            on_progress=self._update_progress,
        )
        self.worker: EDLWorker | None = None
        self._build_menu()
        self._build_ui()

    def _build_menu(self) -> None:
        bar = self.menuBar()
        for name in ("File", "Device", "Firehose", "Partitions", "Tools", "Settings", "Help"):
            bar.addMenu(name)

    def _build_ui(self) -> None:
        root = QWidget()
        layout = QVBoxLayout(root)

        # 3-column workspace
        cols = QHBoxLayout()

        # Left panel: Device & Connection
        left = QVBoxLayout()
        left.addWidget(QLabel("Device & Connection"))
        self.model_combo = QComboBox()
        for m in self.models:
            self.model_combo.addItem(f"{m['name']} ({m['modelCode']}) - {m['bitVersion']}")
        left.addWidget(self.model_combo)

        default_prog = self.models[0]["programmer"] if self.models else ""
        self.elf_input = QLineEdit(default_prog)
        btn_elf = QPushButton("Browse Firehose...")
        btn_elf.clicked.connect(self._browse_elf)
        left.addWidget(self.elf_input)
        left.addWidget(btn_elf)
        left.addStretch()

        # Middle panel: Firmware / Flash Parameters
        mid = QVBoxLayout()
        mid.addWidget(QLabel("Firmware / Flash Parameters"))
        self.slots = {}
        for key in ("BL", "AP", "CP", "CSC", "USERDATA"):
            cb = QCheckBox(key)
            cb.setChecked(key != "USERDATA")
            self.slots[key] = (cb, QLineEdit())
            mid.addWidget(cb)
            mid.addWidget(self.slots[key][1])
        btn_flash = QPushButton("FLASH FIRMWARE")
        btn_flash.clicked.connect(self._on_flash)
        mid.addWidget(btn_flash)
        mid.addStretch()

        # Right panel: Tabs
        tabs = QTabWidget()
        self.console = QTextEdit()
        self.console.setReadOnly(True)
        tabs.addTab(self.console, "Live Console")
        tabs.addTab(QLabel("GPT Partition Table"), "Partition Table")
        tabs.addTab(QLabel("Operation Queue"), "Operations")

        cols.addLayout(left, 28)
        cols.addLayout(mid, 34)
        cols.addWidget(tabs, 38)
        layout.addLayout(cols)

        # Dual Progress Bars
        self.overall_bar = QProgressBar()
        self.part_bar = QProgressBar()
        layout.addWidget(self.overall_bar)
        layout.addWidget(self.part_bar)
        self.setCentralWidget(root)

    def _browse_elf(self) -> None:
        path, _ = QFileDialog.getOpenFileName(
            self, "Select Firehose Loader", "", "Loaders (*.elf *.mbn)"
        )
        if path:
            self.elf_input.setText(path)

    def _on_flash(self) -> None:
        selected = {k: ed.text() for k, (cb, ed) in self.slots.items() if cb.isChecked()}
        self.worker = EDLWorker(
            self.controller,
            lambda c: c.flash_partitions(
                selected, {"auto_reboot": True, "write_efs_backup": True}
            ),
        )
        self.worker.log_signal.connect(self._append_log)
        self.worker.progress_signal.connect(self._update_progress)
        self.worker.start()

    def _append_log(self, ch: str, lvl: str, msg: str) -> None:
        self.console.append(f"[{ch}] {lvl}: {msg}")

    def _update_progress(self, ov: int, pt: int, spd: float, lbl: str) -> None:
        self.overall_bar.setValue(ov)
        self.part_bar.setValue(pt)


if __name__ == "__main__":
    app = QApplication(sys.argv)
    win = MainWindow()
    win.show()
    sys.exit(app.exec())
