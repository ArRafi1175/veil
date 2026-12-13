import sys

import colorama
import qrcode

colorama.just_fix_windows_console()
sys.stdout.reconfigure(encoding="utf-8")
code = qrcode.QRCode(border=4)
code.add_data(sys.argv[1])
code.print_ascii(invert=True)
