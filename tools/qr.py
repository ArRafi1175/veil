import sys

import colorama
import qrcode

colorama.just_fix_windows_console()
code = qrcode.QRCode(border=2)
code.add_data(sys.argv[1])
code.print_ascii(invert=True)
