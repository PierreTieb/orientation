"""Fabrique qrcodes-plots.pdf : 60 QR codes numérotés, 4 par page A4.
JEU FIGÉ : il est imprimé une fois pour toutes, son contenu ne doit plus jamais changer.
Le script s'arrête si la liste SECOURS de js/plots.js a été modifiée."""
import re
import zlib
from pathlib import Path

from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

RACINE = Path(__file__).resolve().parent.parent
js = (RACINE / "js/plots.js").read_text(encoding="utf-8")
secours = re.findall(r'"([A-Z]{3})"', re.search(r"SECOURS = \[(.*?)\]", js, re.S).group(1))
assert len(secours) == len(set(secours)) == 60
assert zlib.crc32(",".join(secours).encode()) == 227860778, "SECOURS a changé : les QR codes déjà imprimés seraient faux"

L, H = A4
l, h = L / 2, H / 2
COTE = 88 * mm

pdf = canvas.Canvas(str(RACINE / "qrcodes-plots.pdf"), pagesize=A4)
pdf.setTitle("Course d'orientation : QR codes des plots")
for i, code in enumerate(secours):
    k = i % 4
    if i and k == 0:
        pdf.showPage()
    if k == 0:  # traits de découpe
        pdf.setDash(2, 3)
        pdf.setLineWidth(0.5)
        pdf.setStrokeGray(0.6)
        pdf.line(l, 0, l, H)
        pdf.line(0, h, L, h)
    x, y = (k % 2) * l, (1 - k // 2) * h
    qr = QrCodeWidget(f"ORIENTATION-{i + 1:02d}", barLevel="Q", barBorder=2)
    a, b, c, d = qr.getBounds()
    dessin = Drawing(COTE, COTE, transform=[COTE / (c - a), 0, 0, COTE / (d - b), 0, 0])
    dessin.add(qr)
    renderPDF.draw(dessin, pdf, x + (l - COTE) / 2, y + 45 * mm)
    pdf.setFillGray(0)
    pdf.setFont("Helvetica-Bold", 44)
    pdf.drawCentredString(x + l / 2, y + 28 * mm, str(i + 1))
    pdf.setFont("Helvetica", 16)
    pdf.drawCentredString(x + l / 2, y + 16 * mm, "  ".join(code))
pdf.save()
print("qrcodes-plots.pdf :", len(secours), "QR codes")
