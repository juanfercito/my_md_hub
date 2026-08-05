import os
from pathlib import Path
from dotenv import load_dotenv

# Cargar variables del archivo .env si existe
load_dotenv()

APP_NAME = "Local MD Hub"
DEFAULT_THEME = os.getenv("APP_THEME", "system")

# Rutas agnósticas (Funcionan en Windows/Ubuntu y en la máquina de cualquier usuario)
BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "gui" / "web"
INDEX_HTML = WEB_DIR / "index.html"

# Tokens para futuras integraciones (Leídos de forma segura)
NOTION_TOKEN = os.getenv("NOTION_TOKEN", "")
SLACK_WEBHOOK_URL = os.getenv("SLACK_WEBHOOK_URL", "")