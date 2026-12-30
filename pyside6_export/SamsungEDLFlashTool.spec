# -*- mode: python ; coding: utf-8 -*-
# PyInstaller specification for single-file Windows GUI build:
#   pyinstaller --noconfirm --clean SamsungEDLFlashTool.spec

from PyInstaller.utils.hooks import collect_submodules

block_cipher = None

# Bundle models.json at the root of _MEIPASS so resource_path("models.json") finds it.
datas = [
    ("models.json", "."),
]

hiddenimports = [
    "PySide6.QtCore",
    "PySide6.QtGui",
    "PySide6.QtWidgets",
    "shiboken6",
    "serial",
    "serial.tools.list_ports",
    "serial.tools.list_ports_windows",
    "usb",
    "usb.core",
    "usb.util",
] + collect_submodules("serial.tools")

a = Analysis(
    ["main_window.py"],
    pathex=["."],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[
        "tkinter",
        "matplotlib",
        "numpy",
        "pandas",
        "scipy",
        "pytest",
    ],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

# Single-file (--onefile) windowed (--noconsole) executable:
exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.zipfiles,
    a.datas,
    [],
    name="SamsungEDLFlashTool",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
