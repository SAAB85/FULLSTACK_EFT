from pathlib import Path
from PIL import Image
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "Presentacion-EFT.pptx"
IMG = ROOT / "img"

INK = RGBColor(0x13, 0x21, 0x2E)
MUTED = RGBColor(0x5D, 0x6B, 0x78)
BG = RGBColor(0xF4, 0xF6, 0xF8)
SURFACE = RGBColor(0xFF, 0xFF, 0xFF)
LINE = RGBColor(0xDF, 0xE5, 0xEA)
BRAND = RGBColor(0x0F, 0x76, 0x6E)
BRAND_STRONG = RGBColor(0x0B, 0x5F, 0x59)
ACCENT = RGBColor(0xF2, 0xB1, 0x34)
MINT = RGBColor(0x99, 0xF6, 0xE4)
SOFT = RGBColor(0xE6, 0xF2, 0xF0)
SOFT_BG = RGBColor(0xF7, 0xFB, 0xFA)
DARK = RGBColor(0x0B, 0x12, 0x20)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)

FONT = "Arial"
MONO = "Consolas"


def set_bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_text(slide, x, y, w, h, text, size=12, color=INK, bold=False, italic=False,
             align=PP_ALIGN.LEFT, font=FONT, valign=MSO_ANCHOR.TOP, spacing=None):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.vertical_anchor = valign
    lines = text.split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(0)
        if spacing is not None:
            p.line_spacing = spacing
        run = p.add_run()
        run.text = line
        run.font.name = font
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.italic = italic
        run.font.color.rgb = color
    return box


def add_bullets(slide, x, y, w, h, items, size=12, color=INK, bullet="•", spacing=6, font=FONT):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(spacing)
        p.line_spacing = 0.95
        if isinstance(item, tuple):
            texto, negrita = item
        else:
            texto, negrita = item, False
        run = p.add_run()
        run.text = f"{bullet}  {texto}" if bullet else texto
        run.font.name = font
        run.font.size = Pt(size)
        run.font.color.rgb = color
        run.font.bold = negrita
    return box


def add_card(slide, x, y, w, h, fill=SURFACE, line=LINE, radius=0.07, line_width=0.75):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.adjustments[0] = radius
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    shape.line.color.rgb = line
    shape.line.width = Pt(line_width)
    shape.text_frame.text = ""
    return shape


def add_oval(slide, x, y, d, fill=BRAND, line=None):
    shape = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(d), Inches(d))
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    if line is None:
        shape.line.fill.background()
    else:
        shape.line.color.rgb = line
        shape.line.width = Pt(1)
    return shape


def add_arrow(slide, x, y, w, h, direction=MSO_SHAPE.RIGHT_ARROW, fill=BRAND):
    shape = slide.shapes.add_shape(direction, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    shape.line.fill.background()
    return shape


def add_footer(slide, number):
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.55), Inches(7.0), Inches(12.23), Inches(0.01))
    line.fill.solid()
    line.fill.fore_color.rgb = LINE
    line.line.fill.background()
    add_text(slide, 0.55, 7.08, 9.0, 0.22, "DSY1104 · EFT · Ferretería Los Maestros",
             size=8.2, color=MUTED)
    add_text(slide, 12.05, 7.05, 0.7, 0.25, f"{number:02d}", size=9.2, color=BRAND, bold=True,
             align=PP_ALIGN.RIGHT)


def add_header(slide, kicker, title, subtitle, number):
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(0.08))
    bar.fill.solid()
    bar.fill.fore_color.rgb = BRAND
    bar.line.fill.background()
    add_text(slide, 0.55, 0.22, 10.5, 0.25, kicker.upper(), size=8.8, color=BRAND, bold=True)
    add_text(slide, 0.55, 0.47, 12.2, 0.62, title, size=27, color=INK, bold=True)
    add_text(slide, 0.55, 1.1, 12.2, 0.36, subtitle, size=12, color=MUTED)
    add_footer(slide, number)


def add_notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


def add_picture_fit(slide, path, x, y, w):
    with Image.open(path) as img:
        ratio = img.height / img.width
    h = w * ratio
    slide.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w), Inches(h))
    return h


def add_table(slide, x, y, w, h, rows, col_widths, header=True, font_size=9.5):
    table_shape = slide.shapes.add_table(len(rows), len(rows[0]), Inches(x), Inches(y), Inches(w), Inches(h))
    table = table_shape.table
    for i, width in enumerate(col_widths):
        table.columns[i].width = Inches(width)
    for r, row in enumerate(rows):
        for c, value in enumerate(row):
            cell = table.cell(r, c)
            cell.text = ""
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.margin_left = Inches(0.06)
            cell.margin_right = Inches(0.06)
            cell.margin_top = Inches(0.03)
            cell.margin_bottom = Inches(0.03)
            cell.fill.solid()
            if header and r == 0:
                cell.fill.fore_color.rgb = BRAND_STRONG
                color = WHITE
                bold = True
            else:
                cell.fill.fore_color.rgb = SURFACE if r % 2 else SOFT_BG
                color = INK
                bold = False
            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.LEFT if c == 0 else PP_ALIGN.CENTER
            run = p.add_run()
            run.text = str(value)
            run.font.name = FONT
            run.font.size = Pt(font_size)
            run.font.bold = bold
            run.font.color.rgb = color
    for r in range(len(rows)):
        table.rows[r].height = Inches(h / len(rows))
    return table


prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

# ---------------------------------------------------------------- slide 1
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, DARK)
# decorative shapes
oval = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(9.5), Inches(-1.2), Inches(4.8), Inches(4.8))
oval.fill.background()
oval.line.color.rgb = BRAND
oval.line.width = Pt(2.5)
brand_bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.12), Inches(7.5))
brand_bar.fill.solid()
brand_bar.fill.fore_color.rgb = BRAND
brand_bar.line.fill.background()
add_oval(slide, 9.55, 5.55, 0.55, fill=ACCENT)
add_text(slide, 0.85, 0.72, 10.5, 0.28, "DUOC UC · ESCUELA DE INFORMÁTICA Y TELECOMUNICACIONES",
         size=9, color=RGBColor(0x93, 0xA4, 0xB5), bold=True)
add_text(slide, 0.85, 1.02, 10.5, 0.28, "DSY1104 · DESARROLLO FULL STACK II",
         size=10, color=MINT, bold=True)
add_text(slide, 0.85, 1.95, 10.8, 0.9, "Ferretería Los Maestros", size=44, color=WHITE, bold=True)
add_text(slide, 0.85, 2.92, 10.8, 0.55, "Evaluación Final Transversal", size=22, color=MINT)
add_text(slide, 0.85, 3.55, 10.8, 0.35, "JWT · refresh token rotatorio · roles · concurrencia",
         size=13, color=RGBColor(0x93, 0xA4, 0xB5))
badge = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.85), Inches(4.25), Inches(2.95), Inches(0.38))
badge.fill.solid()
badge.fill.fore_color.rgb = ACCENT
badge.line.fill.background()
badge.adjustments[0] = 0.25
badge.text_frame.text = ""
add_text(slide, 0.98, 4.28, 2.7, 0.3, "Presentación individual", size=9.5, color=INK, bold=True)
add_text(slide, 0.85, 5.32, 10.5, 0.35, "Sebastián Antipán · Benjamín Sandoval",
         size=15, color=WHITE, bold=True)
add_text(slide, 0.85, 5.72, 10.5, 0.32,
         "Docente Fernando Díaz Gutiérrez · Sección 005V · 16/12/2026",
         size=10.5, color=RGBColor(0x93, 0xA4, 0xB5))
add_notes(slide, "[0:00–0:30] Saludar, presentar el proyecto y al equipo. Decir que la presentación "
          "recorre los nueve puntos que pidió el docente en el mensaje del 8 de diciembre. "
          "Mantener la portada mientras se presenta el equipo.")

# ---------------------------------------------------------------- slide 2
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "La pauta del 8 de diciembre", "De la EP3 a la EFT: nueve puntos",
           "El mensaje del docente era una lista de mejoras concretas; cada una quedó implementada y probada.", 2)
cards = [
    ("1", "CRUD completo", "Usuarios, productos, categorías y boletas con formulario y base."),
    ("2", "Registro de clientes", "Endpoint público que siempre crea una cuenta CLIENTE."),
    ("3", "Boletas completas", "Crear, editar, pagar, anular y eliminar según el estado."),
    ("4", "Refresh tokens", "Hash SHA-256, rotación, logout y reintento automático."),
    ("5", "Seguridad", "JWT_SECRET obligatorio y consola H2 apagada por defecto."),
    ("6", "Sesión en el frontend", "/auth/me, «validando sesión» y refresh ante 401."),
    ("7", "Servicios y Swagger", "ProductoService, UsuarioService y controlador documentado."),
    ("8", "Concurrencia", "Lock pesimista y correlativo de boletas sin carreras."),
    ("9", "Pruebas y defensa", "22 pruebas backend, 49 frontend, documentación y PPT."),
]
for i, (num, titulo, desc) in enumerate(cards):
    col = i % 3
    row = i // 3
    x = 0.55 + col * 4.12
    y = 1.55 + row * 1.55
    add_card(slide, x, y, 3.85, 1.28)
    add_oval(slide, x + 0.18, y + 0.18, 0.36, fill=BRAND if i % 2 == 0 else ACCENT)
    add_text(slide, x + 0.18, y + 0.23, 0.36, 0.28, num, size=10.5,
             color=WHITE if i % 2 == 0 else INK, bold=True, align=PP_ALIGN.CENTER)
    add_text(slide, x + 0.65, y + 0.15, 2.95, 0.28, titulo, size=12.5, color=INK, bold=True)
    add_text(slide, x + 0.65, y + 0.5, 2.95, 0.62, desc, size=9.1, color=MUTED, spacing=0.95)
add_card(slide, 0.55, 6.22, 12.23, 0.5, fill=SOFT, line=SOFT)
add_text(slide, 0.78, 6.34, 11.8, 0.28,
         "Recorrido: arquitectura → modelo de datos → roles → JWT/refresh → frontend → concurrencia → pruebas → demo",
         size=10.5, color=BRAND_STRONG, bold=True)
add_notes(slide, "[0:30–1:30] Explicar que el mensaje del profesor era una pauta de nueve puntos y "
          "que cada uno tiene una diapositiva o una evidencia. No leer las nueve tarjetas: destacar "
          "CRUD, refresh, seguridad, sesión y concurrencia. Decir que todo está en el repositorio "
          "y en la documentación.")

# ---------------------------------------------------------------- slide 3
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Arquitectura", "Dos procesos, un contrato",
           "React pinta y orquesta; Spring Boot autentica, decide y persiste. El navegador nunca toca la base.", 3)
# left diagram
def diagram_box(x, y, w, h, title, detail="", fill=SURFACE, title_color=INK, detail_color=MUTED):
    add_card(slide, x, y, w, h, fill=fill)
    add_text(slide, x + 0.18, y + 0.14, w - 0.36, 0.32, title, size=13, color=title_color, bold=True)
    if detail:
        add_text(slide, x + 0.18, y + 0.48, w - 0.36, h - 0.55, detail, size=9.2, color=detail_color, spacing=0.95)

diagram_box(1.35, 1.58, 4.45, 0.95, "React 19 + Vite · :5173",
            "Rutas, formularios, estado y sesión en el navegador")
add_arrow(slide, 3.2, 2.58, 0.7, 0.32, direction=MSO_SHAPE.DOWN_ARROW)
add_text(slide, 4.05, 2.58, 1.9, 0.3, "HTTP JSON /api/v1", size=8.5, color=BRAND_STRONG, bold=True)
diagram_box(1.35, 2.96, 4.45, 0.95, "Spring Security",
            "Filtro JWT, validación de firma/expiración, roles y CORS", fill=SOFT_BG)
add_arrow(slide, 3.2, 3.96, 0.7, 0.32, direction=MSO_SHAPE.DOWN_ARROW)
diagram_box(1.35, 4.34, 4.45, 0.95, "Controllers → Services → Repositories",
            "DTOs, validación, reglas de negocio y transacciones")
add_arrow(slide, 3.2, 5.34, 0.7, 0.32, direction=MSO_SHAPE.DOWN_ARROW)
diagram_box(1.35, 5.72, 4.45, 0.82, "H2 en archivo · ./data/eftdb",
            "Datos persistentes; migrable a PostgreSQL/MySQL", fill=SOFT_BG)
# right cards
right = [
    ("Frontend", "React + Vite", "SPA con React Router. Cada página usa su servicio; ninguna llama a Axios directo."),
    ("Backend", "Spring Boot 4.1", "API REST /api/v1. Controllers delgados, services con reglas y @Transactional."),
    ("Persistencia", "JPA + H2", "Siete entidades. Datos en archivo; listo para cambiar de motor."),
    ("Seguridad", "JWT + refresh", "Access corto; refresh opaco, con hash, rotación y revocación."),
]
for i, (kicker, title, body) in enumerate(right):
    y = 1.58 + i * 1.26
    add_card(slide, 7.2, y, 5.58, 1.06)
    add_text(slide, 7.42, y + 0.14, 2.0, 0.22, kicker.upper(), size=7.8, color=BRAND, bold=True)
    add_text(slide, 7.42, y + 0.36, 3.0, 0.28, title, size=13, color=INK, bold=True)
    add_text(slide, 9.85, y + 0.18, 2.7, 0.78, body, size=9.1, color=MUTED, spacing=0.95)
add_notes(slide, "[1:30–2:30] Recorrer el diagrama de arriba a abajo: navegador, SPA, Axios, filtro JWT, "
          "controllers/services/repositories y H2. Enfatizar la separación de responsabilidades: "
          "React no decide permisos ni reglas; la API es la única puerta a los datos.")

# ---------------------------------------------------------------- slide 4
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Modelo de datos", "Siete entidades, reglas en el servicio",
           "El cliente puede estimar el total, pero el backend valida stock, precio y estado.", 4)
boxes = [
    ("USUARIO", "username · password (BCrypt)\nrol · activo"),
    ("BOLETA", "numero · fecha · estado\ntotal · observacion"),
    ("DETALLE_BOLETA", "cantidad · precioUnitario\nsubtotal"),
    ("PRODUCTO", "codigo · precio · stock\ncategoria"),
    ("CATEGORIA", "nombre · descripcion"),
]
x0 = 0.55
for i, (title, detail) in enumerate(boxes):
    x = x0 + i * 2.55
    add_card(slide, x, 1.55, 2.05, 1.25, fill=SOFT_BG if i % 2 else SURFACE)
    add_text(slide, x + 0.14, 1.68, 1.8, 0.28, title, size=10.8, color=BRAND_STRONG, bold=True)
    add_text(slide, x + 0.14, 1.99, 1.8, 0.7, detail, size=8.6, color=INK, spacing=0.95)
    if i < len(boxes) - 1:
        add_arrow(slide, x + 2.12, 2.02, 0.34, 0.24)
        label = "1:N" if i != 2 else "N:1"
        if i == 3:
            label = "N:1"
        add_text(slide, x + 2.08, 2.35, 0.45, 0.2, label, size=7.2, color=MUTED, bold=True, align=PP_ALIGN.CENTER)
# below entities
add_card(slide, 0.55, 3.15, 5.95, 1.12, fill=SOFT_BG)
add_text(slide, 0.78, 3.28, 5.5, 0.26, "REFRESH_TOKEN · N:1 USUARIO", size=10.5, color=BRAND_STRONG, bold=True)
add_text(slide, 0.78, 3.58, 5.45, 0.52,
         "tokenHash SHA-256 · expiraEn · revocado · revocadoEn. El valor original solo lo tiene el cliente.",
         size=9.1, color=INK, spacing=0.95)
add_card(slide, 6.82, 3.15, 5.95, 1.12, fill=SOFT_BG)
add_text(slide, 7.05, 3.28, 5.5, 0.26, "CORRELATIVO · FILA BOLETA", size=10.5, color=BRAND_STRONG, bold=True)
add_text(slide, 7.05, 3.58, 5.45, 0.52,
         "Valor bloqueado con SELECT … FOR UPDATE. Genera BOL-00001, BOL-00002, …",
         size=9.1, color=INK, spacing=0.95)
rules = [
    ("Stock y total", "El backend valida y descuenta; el frontend no calcula el total definitivo."),
    ("Precio histórico", "DetalleBoleta guarda el precio unitario del momento de la compra."),
    ("Estados", "PENDIENTE → PAGADA / ANULADA. Anular repone stock; ANULADA es final."),
]
for i, (titulo, desc) in enumerate(rules):
    x = 0.55 + i * 4.12
    add_card(slide, x, 4.75, 3.85, 1.45)
    add_text(slide, x + 0.2, 4.93, 3.4, 0.28, titulo, size=14, color=BRAND_STRONG, bold=True)
    add_text(slide, x + 0.2, 5.3, 3.4, 0.75, desc, size=9.8, color=INK, spacing=1.0)
add_notes(slide, "[2:30–3:30] Explicar la cadena Usuario → Boleta → Detalle → Producto → Categoría. "
          "Señalar que RefreshToken cuelga de Usuario y que Correlativo es una fila de contador. "
          "Remarcar el precio histórico y que el stock/total se validan en el servidor.")

# ---------------------------------------------------------------- slide 5
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Autorización", "Tres roles, una autoridad: el backend",
           "El frontend oculta acciones; la API valida con @PreAuthorize y comprobaciones de propiedad.", 5)
rows = [
    ["Acción", "ADMIN", "VENDEDOR", "CLIENTE"],
    ["Ver catálogo y categorías", "Sí", "Sí", "Sí"],
    ["Gestionar productos y categorías", "Sí", "No", "No"],
    ["Comprar / crear boleta", "Sí", "No", "Sí"],
    ["Ver todas las boletas", "Sí", "Sí", "No"],
    ["Ver boletas propias", "Sí", "Sí", "Sí"],
    ["Editar, pagar, anular o eliminar boleta", "Sí", "No", "No"],
    ["Gestionar usuarios", "Sí", "No", "No"],
    ["Registrarse como cliente", "Público", "Público", "Público"],
]
add_table(slide, 0.75, 1.55, 11.8, 4.4, rows, [5.1, 2.1, 2.2, 2.2], font_size=10.5)
add_card(slide, 0.75, 6.18, 11.8, 0.55, fill=SOFT, line=SOFT)
add_text(slide, 0.98, 6.3, 11.4, 0.3,
         "Regla: el CLIENTE solo ve sus boletas; el VENDEDOR no modifica; el ADMIN no puede desactivarse ni quedar solo.",
         size=10.5, color=BRAND_STRONG, bold=True)
add_notes(slide, "[3:30–4:15] Recorrer la matriz sin leer todas las filas: destacar que la seguridad "
          "está en la API, no en la interfaz. Mencionar las reglas del ADMIN y que el registro público "
          "solo crea CLIENTE.")

# ---------------------------------------------------------------- slide 6
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "JWT + refresh token", "Dos credenciales, dos tiempos",
           "El access token autoriza; el refresh token renueva sin volver a pedir la contraseña.", 6)
add_card(slide, 0.55, 1.6, 3.7, 2.0)
add_text(slide, 0.78, 1.76, 3.2, 0.26, "ACCESS TOKEN", size=10, color=BRAND, bold=True)
add_text(slide, 0.78, 2.04, 3.25, 0.36, "JWT HS256 · 2 h", size=20, color=INK, bold=True)
add_bullets(slide, 0.78, 2.5, 3.2, 0.95, [
    "Se envía en cada petición: Authorization: Bearer.",
    "Claims: sub, nombre, rol, exp.",
    "La firma usa JWT_SECRET (32 bytes mínimo).",
], size=9.3, color=INK, spacing=4)
add_card(slide, 0.55, 3.8, 3.7, 2.1, fill=SOFT_BG)
add_text(slide, 0.78, 3.96, 3.2, 0.26, "REFRESH TOKEN", size=10, color=BRAND, bold=True)
add_text(slide, 0.78, 4.24, 3.25, 0.36, "Opaco · 7 días", size=20, color=INK, bold=True)
add_bullets(slide, 0.78, 4.7, 3.2, 1.0, [
    "256 bits aleatorios; en la base solo su hash SHA-256.",
    "Rota en cada uso; el anterior queda revocado.",
    "Logout, desactivación o cambio de contraseña lo revocan.",
], size=9.3, color=INK, spacing=4)
# right flow
steps = [
    ("1", "Login", "usuario + contraseña → access + refresh"),
    ("2", "Petición normal", "filtro valida firma, expiración y cuenta activa"),
    ("3", "Respuesta 401", "el frontend pide POST /auth/refresh"),
    ("4", "Rotación", "se revoca el token usado y se emiten dos nuevos"),
    ("5", "Logout", "POST /auth/logout revoca el refresh vigente"),
]
for i, (num, title, desc) in enumerate(steps):
    y = 1.6 + i * 0.95
    add_card(slide, 4.75, y, 8.03, 0.78, fill=SURFACE)
    add_oval(slide, 4.92, y + 0.2, 0.38, fill=BRAND if i % 2 == 0 else ACCENT)
    add_text(slide, 4.92, y + 0.25, 0.38, 0.25, num, size=10.5,
             color=WHITE if i % 2 == 0 else INK, bold=True, align=PP_ALIGN.CENTER)
    add_text(slide, 5.48, y + 0.12, 2.1, 0.25, title, size=12.2, color=INK, bold=True)
    add_text(slide, 5.48, y + 0.4, 7.0, 0.28, desc, size=9.4, color=MUTED)
add_card(slide, 0.55, 6.2, 12.23, 0.5, fill=SOFT, line=SOFT)
add_text(slide, 0.78, 6.31, 11.8, 0.28,
         "El rol efectivo se lee de la base; el claim «rol» del JWT es informativo. Un usuario desactivado deja de pasar el filtro.",
         size=10.2, color=BRAND_STRONG, bold=True)
add_notes(slide, "[4:15–5:30] Explicar por qué hay dos tokens: el access es corto y stateless; el refresh "
          "es opaco, persistido como hash, y se puede revocar. Recorrer el flujo de cinco pasos. "
          "Importante: el rol se carga de la base y un usuario desactivado no pasa el filtro.")

# ---------------------------------------------------------------- slide 7
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Sesión en el frontend", "Validar antes de mostrar",
           "Al recargar no se pinta una ruta privada con un token vencido: primero se valida.", 7)
# three columns
cols = [
    ("AL CARGAR", "localStorage → /auth/me", [
        "AuthProvider lee `eft.sesion`.",
        "Si hay token, activa `validando`.",
        "GET /auth/me con el interceptor.",
        "Las rutas privadas muestran «Validando sesión…».",
    ], "La sesión guardada se confirma contra el servidor."),
    ("PETICIÓN NORMAL", "Axios adjunta el access", [
        "El request interceptor lee la sesión.",
        "Agrega Authorization: Bearer.",
        "El backend valida firma, expiración y cuenta activa.",
        "Si responde 200, la página sigue.",
    ], "La API es la autoridad; el frontend solo acompaña."),
    ("SI RESPUESTA 401", "single-flight + reintento", [
        "El response interceptor detecta el 401.",
        "Comparte una sola promesa de refresh.",
        "Guarda la sesión nueva y emite un evento.",
        "Reintenta una vez con el token nuevo.",
    ], "Si el refresh falla: borra la sesión y redirige al login."),
]
for i, (kicker, title, bullets, footer) in enumerate(cols):
    x = 0.55 + i * 4.12
    add_card(slide, x, 1.55, 3.85, 3.55, fill=SURFACE if i != 2 else SOFT_BG)
    add_text(slide, x + 0.2, 1.72, 3.4, 0.22, kicker, size=8.4, color=BRAND, bold=True)
    add_text(slide, x + 0.2, 1.98, 3.45, 0.28, title, size=14.5, color=INK, bold=True)
    add_bullets(slide, x + 0.2, 2.4, 3.4, 1.95, bullets, size=9.4, color=INK, spacing=5)
    add_text(slide, x + 0.2, 4.55, 3.4, 0.42, footer, size=8.6, color=BRAND_STRONG, bold=True, spacing=0.95)
add_card(slide, 0.55, 5.35, 12.23, 1.1, fill=SURFACE)
add_text(slide, 0.78, 5.48, 3.0, 0.24, "CÓDIGO CLAVE", size=8.4, color=BRAND, bold=True)
add_text(slide, 0.78, 5.72, 11.7, 0.65,
         "renovacionEnCurso ??= axios.post('/auth/refresh', { refreshToken })\noriginal._reintentado = true   // reintenta una sola vez, no entra en bucle",
         size=10.2, color=BRAND_STRONG, font=MONO, spacing=1.0)
add_notes(slide, "[5:30–6:30] Explicar el estado de validación y el interceptor. Hacer énfasis en que "
          "varias peticiones 401 comparten una sola renovación y que la petición reintentada no puede "
          "volver a renovar. Si el refresh falla, se limpia la sesión y se redirige al login.")

# ---------------------------------------------------------------- slide 8
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Gestión de usuarios", "Administrar, no borrar",
           "La cuenta se desactiva para conservar la trazabilidad de las boletas.", 8)
add_bullets(slide, 0.55, 1.65, 5.9, 1.6, [
    "ADMIN: crear, editar nombre, cambiar rol, activar/desactivar y resetear contraseña.",
    "Registro público: POST /auth/registro; siempre rol CLIENTE y activo.",
    "Reglas: un admin no puede desactivarse; siempre queda al menos un admin activo.",
    "Al desactivar o cambiar la contraseña se revocan los refresh tokens.",
    "El controlador de usuarios está documentado en Swagger.",
], size=10.5, color=INK, spacing=7)
add_card(slide, 0.55, 3.35, 5.9, 1.85, fill=SOFT_BG)
add_text(slide, 0.78, 3.52, 5.4, 0.25, "ENDPOINTS", size=8.6, color=BRAND, bold=True)
add_text(slide, 0.78, 3.78, 5.45, 1.3,
         "GET/POST /api/v1/usuarios\nPUT /api/v1/usuarios/{id}\nPATCH /api/v1/usuarios/{id}/rol · /estado\nPOST /api/v1/auth/registro",
         size=10.0, color=INK, font=MONO, spacing=1.0)
add_picture_fit(slide, IMG / "usuarios.png", 7.0, 1.65, 5.75)
add_text(slide, 7.0, 5.45, 5.6, 0.4, "Vista real de administración de usuarios.", size=8.5, color=MUTED, italic=True)
add_notes(slide, "[6:30–7:15] Mostrar la pantalla de usuarios y explicar que el borrado de usuarios es "
          "lógico. Mencionar la autoprotección del admin, el registro público y que desactivar revoca "
          "los tokens. Señalar que la API rechaza igual aunque el frontend oculte el botón.")

# ---------------------------------------------------------------- slide 9
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Reglas de negocio", "La boleta manda: stock, precio y estado",
           "El backend recalcula y bloquea; el frontend solo muestra y envía intenciones.", 9)
add_bullets(slide, 0.55, 1.65, 5.9, 1.8, [
    "Crear: valida stock, descuenta, guarda precio unitario y calcula el total.",
    "Editar: solo PENDIENTE; devuelve stock anterior, aplica el nuevo y recalcula.",
    "PENDIENTE → PAGADA / ANULADA. Anular repone stock; ANULADA es final.",
    "Eliminar: solo no pagada. Una PAGADA primero se anula.",
    "Visibilidad: CLIENTE solo las propias; VENDEDOR lee todas; ADMIN gestiona.",
], size=10.4, color=INK, spacing=7)
add_card(slide, 0.55, 3.55, 5.9, 1.6, fill=SOFT_BG)
add_text(slide, 0.78, 3.71, 5.4, 0.25, "NÚMERO DE BOLETA", size=8.6, color=BRAND, bold=True)
add_text(slide, 0.78, 3.98, 5.45, 0.85,
         "BOL-00001, BOL-00002, …\nGenerado con la fila BOLETA de la tabla correlativos, bloqueada y dentro de la misma transacción.",
         size=9.6, color=INK, spacing=1.0)
add_picture_fit(slide, IMG / "boleta-admin.png", 7.0, 1.65, 5.75)
add_text(slide, 7.0, 5.45, 5.6, 0.4, "Detalle de boleta con acciones de ADMIN.", size=8.5, color=MUTED, italic=True)
add_notes(slide, "[7:15–8:15] Explicar las reglas de estado y de edición. Mostrar la boleta y mencionar "
          "que el precio unitario queda como fotografía. Recalcar que el total y el stock se manejan "
          "en el servidor.")

# ---------------------------------------------------------------- slide 10
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Concurrencia", "Dos compras, un mismo stock",
           "El lock se toma antes de leer el stock; el número de boleta sale de una fila bloqueada.", 10)
# left risk/solution
add_card(slide, 0.55, 1.55, 5.9, 1.55, fill=RGBColor(0xFD, 0xF2, 0xE4))
add_text(slide, 0.78, 1.7, 5.4, 0.25, "EL RIESGO", size=8.6, color=RGBColor(0x9A, 0x5B, 0x00), bold=True)
add_text(slide, 0.78, 1.97, 5.45, 0.95,
         "Dos hilos leen el mismo stock (5), ambos creen que hay 3 disponibles y venden 3.\nResultado: stock -1 y una boleta que no se puede cumplir.",
         size=10.0, color=INK, spacing=1.0)
add_card(slide, 0.55, 3.25, 5.9, 1.7, fill=SOFT_BG)
add_text(slide, 0.78, 3.4, 5.4, 0.25, "LA SOLUCIÓN", size=8.6, color=BRAND, bold=True)
add_text(slide, 0.78, 3.67, 5.45, 1.1,
         "@Lock(PESSIMISTIC_WRITE) en ProductoRepository.\nLos IDs se bloquean en orden ascendente; el segundo hilo espera y ve el stock ya actualizado.",
         size=10.0, color=INK, spacing=1.0)
# right number
add_card(slide, 6.8, 1.55, 5.98, 3.4, fill=SURFACE)
add_text(slide, 7.03, 1.71, 5.4, 0.25, "NÚMERO SEGURO", size=8.6, color=BRAND, bold=True)
add_text(slide, 7.03, 2.0, 5.45, 0.34, "Correlativo con lock", size=18, color=INK, bold=True)
add_bullets(slide, 7.03, 2.45, 5.35, 2.1, [
    "Tabla correlativos: fila BOLETA.",
    "buscarParaActualizar → valor + 1 → BOL-%05d.",
    "Misma transacción que la boleta: si falla, el incremento se revierte.",
    "Boleta.numero tiene restricción única como última defensa.",
], size=9.8, color=INK, spacing=5)
# bottom evidence
add_card(slide, 0.55, 5.2, 12.23, 1.2, fill=SOFT, line=SOFT)
add_text(slide, 0.78, 5.34, 11.7, 0.25, "EVIDENCIA AUTOMATIZADA", size=8.6, color=BRAND_STRONG, bold=True)
add_text(slide, 0.78, 5.6, 11.7, 0.65,
         "Stock 5 + dos compras de 3 → una responde OK y la otra «Stock insuficiente»; el stock final es 2.\nStock 10 + dos compras de 1 → ambas OK, números distintos y stock final 8.   (BoletaConcurrencyTest)",
         size=9.8, color=INK, spacing=1.0)
add_notes(slide, "[8:15–9:00] Explicar por qué un if no basta. Describir el lock pesimista, el orden de "
          "los IDs y el correlativo bloqueado. Mencionar que synchronized no sirve entre instancias "
          "y que @Version es la alternativa optimista. Cerrar con las dos pruebas.")

# ---------------------------------------------------------------- slide 11
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Configuración segura", "Sin secretos en el repositorio",
           "Lo que no se puede mostrar… no se despliega.", 11)
# code card
add_card(slide, 0.55, 1.55, 6.0, 2.1, fill=RGBColor(0x0B, 0x12, 0x20))
add_text(slide, 0.78, 1.7, 5.5, 0.25, "application.properties", size=8.5, color=MINT, bold=True)
add_text(slide, 0.78, 2.0, 5.5, 1.25,
         "app.jwt.secret=${JWT_SECRET}\nspring.h2.console.enabled=${H2_CONSOLE_ENABLED:false}\napp.jwt.expiracion-ms=${JWT_EXPIRACION_MS:7200000}",
         size=11.5, color=WHITE, font=MONO, spacing=1.25)
add_bullets(slide, 0.55, 3.95, 6.0, 2.3, [
    "JWT_SECRET obligatorio; si falta o mide menos de 32 bytes, la app no inicia.",
    "Consola H2 apagada por defecto; solo se habilita con variable de entorno.",
    "CORS limitado a orígenes configurados; CSRF desactivado porque la API es stateless con Bearer.",
    "Contraseñas con BCrypt; validación de DTOs; errores sin stacktrace.",
], size=10.0, color=INK, spacing=6)
# right cards
right = [
    ("NO VERSIONAMOS", "data/, target/, node_modules/, dist/, .env y claves."),
    ("AUTO-PROTECCIÓN", "Un admin no puede desactivarse; siempre queda al menos un admin activo."),
    ("REVOCACIÓN", "Desactivar la cuenta o cambiar la contraseña revoca los refresh tokens."),
]
for i, (kicker, body) in enumerate(right):
    y = 1.55 + i * 1.55
    add_card(slide, 6.9, y, 5.88, 1.32, fill=SOFT_BG if i % 2 == 0 else SURFACE)
    add_text(slide, 7.13, y + 0.16, 5.2, 0.22, kicker, size=8.4, color=BRAND, bold=True)
    add_text(slide, 7.13, y + 0.45, 5.35, 0.72, body, size=10.0, color=INK, spacing=1.0)
add_card(slide, 6.9, 6.2, 5.88, 0.45, fill=SOFT, line=SOFT)
add_text(slide, 7.13, 6.29, 5.4, 0.26, "La clave de los tests es de test; no es la de producción.",
         size=9.0, color=BRAND_STRONG, bold=True)
add_notes(slide, "[9:00–9:45] Mostrar las dos propiedades críticas: JWT_SECRET sin default y H2 console "
          "con default false. Explicar CORS, CSRF y BCrypt. Mencionar que las pruebas usan una clave "
          "de test declarada en test, no la de producción.")

# ---------------------------------------------------------------- slide 12
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Contrato y capa de servicios", "Un contrato visible y páginas limpias",
           "27 endpoints documentados; las páginas no llaman a Axios directo.", 12)
add_picture_fit(slide, IMG / "swagger.png", 0.55, 1.55, 6.45)
add_text(slide, 0.55, 5.65, 6.3, 0.35, "Swagger UI real: /swagger-ui/index.html", size=8.5, color=MUTED, italic=True)
add_bullets(slide, 7.25, 1.65, 5.5, 2.6, [
    "Swagger UI en /swagger-ui/index.html; OpenAPI JSON en /v3/api-docs.",
    "UsuarioController con @Tag, @Operation y @SecurityRequirement.",
    "Servicios del frontend: Auth, Usuario, Producto, Categoría y Boleta.",
    "Las páginas solo usan servicios; Axios centraliza base URL, token y 401.",
    "DTOs: UsuarioResponse no expone la contraseña.",
], size=10.2, color=INK, spacing=7)
add_card(slide, 7.25, 4.55, 5.53, 1.6, fill=SOFT_BG)
add_text(slide, 7.48, 4.7, 5.1, 0.25, "27 ENDPOINTS", size=8.5, color=BRAND, bold=True)
add_text(slide, 7.48, 4.98, 5.15, 1.0,
         "5 autenticación · 6 usuarios · 5 productos · 5 categorías · 6 boletas\nDocumentación completa en docs/API.md",
         size=9.6, color=INK, spacing=1.0)
add_notes(slide, "[9:45–10:30] Mostrar Swagger y el controlador de usuarios. Explicar la capa de servicios "
          "del frontend y por qué las páginas no llaman a Axios directo. Mencionar que los DTOs evitan "
          "exponer contraseñas y relaciones internas.")

# ---------------------------------------------------------------- slide 13
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Pruebas", "22 + 49 = confianza para la demo",
           "No solo que compile: que las invariantes sigan en pie después de cada cambio.", 13)
add_card(slide, 0.55, 1.55, 3.5, 2.0, fill=SURFACE)
add_text(slide, 0.78, 1.7, 2.0, 0.24, "BACKEND", size=8.5, color=BRAND, bold=True)
add_text(slide, 0.78, 1.95, 2.8, 0.8, "22", size=44, color=BRAND_STRONG, bold=True)
add_text(slide, 0.78, 2.75, 2.9, 0.55, "pruebas JUnit 5 + MockMvc\nH2 en memoria", size=9.2, color=MUTED, spacing=0.95)
add_card(slide, 4.3, 1.55, 3.5, 2.0, fill=SURFACE)
add_text(slide, 4.53, 1.7, 2.0, 0.24, "FRONTEND", size=8.5, color=BRAND, bold=True)
add_text(slide, 4.53, 1.95, 2.8, 0.8, "49", size=44, color=BRAND_STRONG, bold=True)
add_text(slide, 4.53, 2.75, 2.9, 0.55, "pruebas Vitest + Testing Library\njsdom", size=9.2, color=MUTED, spacing=0.95)
add_card(slide, 8.05, 1.55, 4.73, 2.0, fill=SOFT_BG)
add_text(slide, 8.28, 1.7, 4.2, 0.24, "COBERTURA DEL NÚCLEO", size=8.5, color=BRAND, bold=True)
add_text(slide, 8.28, 2.0, 4.25, 0.35, "API 91% · auth 97% · validaciones 96%", size=12.0, color=INK, bold=True)
add_text(slide, 8.28, 2.42, 4.25, 0.85,
         "El núcleo lógico está cubierto; las páginas se validan en la demo y en pruebas manuales.",
         size=9.2, color=MUTED, spacing=0.95)
add_card(slide, 0.55, 3.8, 12.23, 1.25, fill=SURFACE)
add_text(slide, 0.78, 3.94, 4.0, 0.24, "QUÉ CUBRE", size=8.5, color=BRAND, bold=True)
add_text(slide, 0.78, 4.22, 11.75, 0.7,
         "Backend: login, refresh/logout, usuarios, registro, boletas, categorías, stock y concurrencia.\nFrontend: cliente Axios (refresh y single-flight), contexto de sesión, rutas, registro, usuarios y validaciones.",
         size=9.9, color=INK, spacing=1.0)
add_card(slide, 0.55, 5.25, 12.23, 1.1, fill=SOFT, line=SOFT)
add_text(slide, 0.78, 5.4, 4.0, 0.24, "CÓMO SE EJECUTAN", size=8.5, color=BRAND_STRONG, bold=True)
add_text(slide, 0.78, 5.67, 11.75, 0.5,
         ".\\mvnw.cmd test        npm run test:run        npm run build",
         size=12.5, color=BRAND_STRONG, font=MONO, bold=True)
add_notes(slide, "[10:30–11:15] Decir los números y qué cubren. No leer la lista completa. Destacar que "
          "hay pruebas específicas de seguridad y de concurrencia, y que se pueden ejecutar en vivo. "
          "Aclarar que la cobertura global no fue el foco de la pauta; el núcleo lógico está sobre 90%.")

# ---------------------------------------------------------------- slide 14
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Demo en vivo", "Recorrido de 6 pasos",
           "Primero seguridad, después datos, finalmente consulta del contrato.", 14)
add_bullets(slide, 0.55, 1.65, 5.9, 3.0, [
    "Login ADMIN y recarga de /productos: aparece «Validando sesión…».",
    "Access token inválido en localStorage: el interceptor renueva y reintenta.",
    "Alta, edición y desactivación de usuario; registro público de cliente.",
    "Compra como cliente; ADMIN edita una boleta PENDIENTE.",
    "ADMIN paga, anula y muestra el stock repuesto; elimina una boleta anulada.",
    "Swagger del controlador de usuarios y ejecución de las pruebas.",
], size=10.8, color=INK, spacing=9)
add_card(slide, 0.55, 5.0, 5.9, 1.5, fill=SOFT_BG)
add_text(slide, 0.78, 5.15, 5.4, 0.24, "ANTES DE MOSTRAR", size=8.5, color=BRAND, bold=True)
add_text(slide, 0.78, 5.42, 5.45, 0.9,
         "Backend con JWT_SECRET, frontend en :5173, consola H2 apagada.\nUsuarios demo: admin/admin123 · vendedor/vendedor123 · cliente/cliente123",
         size=9.6, color=INK, spacing=1.0)
add_picture_fit(slide, IMG / "tienda.png", 7.0, 1.65, 5.75)
add_text(slide, 7.0, 5.45, 5.6, 0.4, "Tienda: el frontend solo envía producto y cantidad.", size=8.5, color=MUTED, italic=True)
add_notes(slide, "[11:15–12:00] Seguir el orden de la lista. Si se cae el tiempo, priorizar: refresh, "
          "usuarios/registro, boleta y Swagger. Recordar que el backend debe estar corriendo con "
          "JWT_SECRET y el frontend con npm run dev.")

# ---------------------------------------------------------------- slide 15
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Trabajo en equipo", "Dos personas, un solo dominio",
           "La presentación es individual: ambos podemos explicar el flujo completo y responder por todo.", 15)
add_card(slide, 0.55, 1.55, 5.95, 1.9, fill=SURFACE)
add_text(slide, 0.78, 1.7, 5.2, 0.25, "SEBASTIÁN ANTIPÁN", size=8.5, color=BRAND, bold=True)
add_text(slide, 0.78, 1.98, 5.2, 0.3, "Backend y seguridad", size=16, color=INK, bold=True)
add_bullets(slide, 0.78, 2.4, 5.45, 0.9, [
    "JWT, refresh tokens, logout y /auth/me.",
    "Usuarios, roles y reglas de administración.",
    "Concurrencia, correlativo y pruebas de integración.",
], size=9.6, color=INK, spacing=4)
add_card(slide, 0.55, 3.65, 5.95, 1.9, fill=SURFACE)
add_text(slide, 0.78, 3.8, 5.2, 0.25, "BENJAMÍN SANDOVAL", size=8.5, color=BRAND, bold=True)
add_text(slide, 0.78, 4.08, 5.2, 0.3, "Frontend y pruebas", size=16, color=INK, bold=True)
add_bullets(slide, 0.78, 4.5, 5.45, 0.9, [
    "Sesión, /auth/me, interceptor de refresh y single-flight.",
    "Usuarios, registro y pantallas de la tienda.",
    "Servicios, validaciones y pruebas con Vitest.",
], size=9.6, color=INK, spacing=4)
add_card(slide, 6.85, 1.55, 5.93, 4.0, fill=SOFT_BG)
add_text(slide, 7.08, 1.7, 5.2, 0.25, "COMPARTIDO", size=8.5, color=BRAND, bold=True)
add_text(slide, 7.08, 1.98, 5.4, 0.32, "Modelo, reglas y demo", size=16, color=INK, bold=True)
add_bullets(slide, 7.08, 2.45, 5.35, 1.7, [
    "Modelo de datos y reglas de boletas.",
    "Documentación, PPT y banco de preguntas.",
    "Ensayos cruzados: cada uno presenta la sección del otro.",
], size=9.8, color=INK, spacing=6)
add_card(slide, 7.08, 4.3, 5.45, 1.0, fill=SURFACE)
add_text(slide, 7.28, 4.45, 5.0, 0.7,
         "GitHub: ramas y PR revisados. Cada integrante firma sus commits con su identidad.",
         size=9.6, color=BRAND_STRONG, bold=True, spacing=1.0)
add_card(slide, 0.55, 5.85, 12.23, 0.55, fill=SOFT, line=SOFT)
add_text(slide, 0.78, 5.96, 11.8, 0.3,
         "Reparto de preparación, no de responsabilidad: la defensa es individual y ambos debemos poder explicar todo.",
         size=10.4, color=BRAND_STRONG, bold=True)
add_notes(slide, "[12:00–12:30] Presentar la división de preparación sin excusas. Decir que ambos "
          "entendemos el flujo completo y que la presentación es individual. Mencionar el flujo de "
          "GitHub y que hay al menos un aporte de cada integrante.")

# ---------------------------------------------------------------- slide 16
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Para cerrar", "Las preguntas que vienen",
           "Respuestas cortas y con evidencia.", 16)
qa = [
    ("¿Por qué dos tokens?", "Access corto (2 h) y refresh opaco, revocable y rotatorio (7 d)."),
    ("¿Por qué guardar el refresh como hash?", "Si se filtra la base no se obtiene la sesión original."),
    ("¿Cómo evitan la sobreventa?", "Lock pesimista sobre el producto dentro de la transacción."),
    ("¿Cómo renuevan sin cerrar sesión?", "401 → una sola renovación → reintento único."),
    ("¿Dónde está la seguridad?", "En el backend: filtro JWT, @PreAuthorize y reglas de servicio."),
]
for i, (q, a) in enumerate(qa):
    if i < 3:
        x = 0.55 + i * 4.12
        y = 1.55
        w = 3.85
    else:
        x = 0.55 + (i - 3) * 6.2
        y = 3.2
        w = 5.9
    add_card(slide, x, y, w, 1.38)
    add_text(slide, x + 0.2, y + 0.14, w - 0.4, 0.28, q, size=12.0, color=INK, bold=True)
    add_text(slide, x + 0.2, y + 0.5, w - 0.4, 0.75, a, size=9.6, color=MUTED, spacing=1.0)
# Footer band with repo
add_card(slide, 0.55, 5.35, 12.23, 1.1, fill=SOFT, line=SOFT)
add_text(slide, 0.78, 5.48, 3.0, 0.25, "REPOSITORIO Y DOCUMENTACIÓN", size=8.5, color=BRAND_STRONG, bold=True)
add_text(slide, 0.78, 5.76, 11.75, 0.32,
         "github.com/SAAB85/FULLSTACK_EFT  ·  docs/  ·  Swagger: localhost:8080/swagger-ui/index.html",
         size=11.5, color=INK, font=MONO, bold=True)
add_text(slide, 0.78, 6.14, 11.75, 0.25, "Gracias. ¿Preguntas?", size=12.5, color=BRAND_STRONG, bold=True)
add_notes(slide, "[12:30–13:00] Invitar preguntas. Contestar corto y, si hace falta, volver a la diapositiva "
          "o al código. Recordar el repo y los documentos. Tener el anexo (diapositiva 17) para ubicar "
          "archivos rápido.")

# ---------------------------------------------------------------- slide 17 (anexo)
slide = prs.slides.add_slide(prs.slide_layouts[6])
set_bg(slide, BG)
add_header(slide, "Anexo de apoyo", "Mapa de archivos y comandos",
           "Para ubicar rápido un archivo si el docente pide mostrarlo o modificarlo.", 17)
add_card(slide, 0.55, 1.55, 6.0, 4.6, fill=SURFACE)
add_text(slide, 0.78, 1.7, 5.4, 0.25, "BACKEND · backend/src/main/java/cl/duoc/fullstack/eft/", size=8.4, color=BRAND, bold=True)
add_text(slide, 0.78, 2.0, 5.45, 3.9,
         "controller/AuthController.java\ncontroller/UsuarioController.java\nservice/AuthService.java\nservice/RefreshTokenService.java\nservice/UsuarioService.java\nservice/BoletaService.java\nsecurity/JwtService.java\nsecurity/JwtAuthenticationFilter.java\nsecurity/SecurityConfig.java\nrepository/ProductoRepository.java\nrepository/CorrelativoRepository.java",
         size=9.0, color=INK, font=MONO, spacing=1.08)
add_card(slide, 6.78, 1.55, 6.0, 4.6, fill=SURFACE)
add_text(slide, 7.0, 1.7, 5.4, 0.25, "FRONTEND · frontend/src/", size=8.4, color=BRAND, bold=True)
add_text(slide, 7.0, 2.0, 5.45, 3.9,
         "api/client.js\napi/client.test.js\nauth/AuthContext.jsx\nauth/ProtectedRoute.jsx\nauth/sesion.js\nservices/*Service.js\npages/AdminUsuarios.jsx\npages/Registro.jsx\npages/BoletaDetalle.jsx\npages/Productos.jsx\nvalidaciones/validar*.js",
         size=9.0, color=INK, font=MONO, spacing=1.08)
add_card(slide, 0.55, 6.25, 12.23, 0.55, fill=SOFT, line=SOFT)
add_text(slide, 0.78, 6.36, 11.8, 0.3,
         "env: JWT_SECRET (obligatorio) · H2_CONSOLE_ENABLED (opcional)   |   demo: admin/admin123, vendedor/vendedor123, cliente/cliente123",
         size=9.2, color=BRAND_STRONG, bold=True)
add_notes(slide, "Anexo para ubicar archivos durante preguntas. No se presenta salvo que se necesite.")

prs.save(OUT)
print("OK", OUT, "slides:", len(prs.slides))
