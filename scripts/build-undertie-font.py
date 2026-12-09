"""
Tạo phông "Undertie" chỉ chứa một ký tự: dấu nối ‿ (U+203F).

Phông chính của website (Be Vietnam Pro, Baloo 2) không có ký tự này, nên trình duyệt
mượn phông hệ thống và vẽ ra một gạch phẳng trông như dấu gạch dưới « _ ».
Phông này vẽ ‿ thành một cung cong rõ, nằm ngay dưới chân chữ.
Dùng qua @font-face với unicode-range: U+203F trong src/app/globals.css.

Chạy lại: python3 scripts/build-undertie-font.py  (cần fonttools + brotli)
"""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

UPM = 1000
ADVANCE = 620


def tie_glyph():
    pen = TTGlyphPen(None)
    # Hình lưỡi liềm: cạnh trên và cạnh dưới là hai đường cong bậc hai gặp nhau ở hai đầu.
    # Đi theo chiều kim đồng hồ (quy ước contour ngoài của TrueType).
    # Hai đầu chạm chân chữ, đáy cung xuống khoảng -205 (đơn vị 1000/em),
    # chỗ dày nhất khoảng 120 để nhìn rõ cả ở cỡ chữ nhỏ trên điện thoại.
    pen.moveTo((30, 60))
    pen.qCurveTo((310, -230), (590, 60))  # cạnh trên, từ trái sang phải
    pen.qCurveTo((310, -470), (30, 60))   # cạnh dưới, từ phải về trái
    pen.closePath()
    return pen.glyph()


def empty_glyph():
    return TTGlyphPen(None).glyph()


fb = FontBuilder(UPM, isTTF=True)
order = [".notdef", "undertie"]
fb.setupGlyphOrder(order)
fb.setupCharacterMap({0x203F: "undertie"})
fb.setupGlyf({".notdef": empty_glyph(), "undertie": tie_glyph()})
fb.setupHorizontalMetrics({".notdef": (500, 0), "undertie": (ADVANCE, 30)})
fb.setupHorizontalHeader(ascent=900, descent=-250)
fb.setupNameTable({"familyName": "Undertie", "styleName": "Regular"})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-250, usWinAscent=900, usWinDescent=250)
fb.setupPost()
fb.font.flavor = "woff2"
fb.save("public/fonts/undertie.woff2")
print("Đã tạo public/fonts/undertie.woff2")
