import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env file from ai-service root directory
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# Server Configuration
PORT = int(os.getenv("PORT", 8001))
HOST = os.getenv("HOST", "127.0.0.1")

# MongoDB Database Configuration
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/findit")
DATABASE_NAME = "findit"
COLLECTION_NAME = "itemreports"

# Safe Uploads Directory Resolution (relative to ai-service or project root)
_env_uploads = os.getenv("UPLOADS_DIR", "../backend/uploads")
UPLOADS_DIR = (BASE_DIR / _env_uploads).resolve()

# Pretrained AI Models
CLIP_MODEL_NAME = os.getenv("CLIP_MODEL", "ViT-B-32-quickgelu")
CLIP_PRETRAINED = os.getenv("CLIP_PRETRAINED", "openai")
SBERT_MODEL_NAME = os.getenv("SBERT_MODEL", "sentence-transformers/all-MiniLM-L6-v2")

# 5-Factor Matching Weights. See README "Validation Dataset" for measured results:
# on the research data the grid search could not beat these defaults, and
# location / time are not covered by that dataset (their values are unknown).
INITIAL_WEIGHTS = {
    "visual": 0.20,
    "textual": 0.30,
    "location": 0.15,
    "time": 0.15,
    "attribute": 0.20,
}

# Runtime Active Weights (Supports Dynamic Online Fine-Tuning)
CURRENT_WEIGHTS = dict(INITIAL_WEIGHTS)

# Ranking Configuration
DEFAULT_TOP_K = int(os.getenv("DEFAULT_TOP_K", 5))
MAX_TOP_K = int(os.getenv("MAX_TOP_K", 20))
TIME_DECAY_LAMBDA = 0.10  # Exponential decay parameter per day difference
