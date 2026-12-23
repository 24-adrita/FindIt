# FindIt — Explainable Multimodal Lost and Found Matching System

FindIt is an intelligent, privacy-first, explainable lost-and-found matching platform engineered for universities and metropolitan municipal districts (e.g., Sylhet Metropolitan Network). The platform bridges citizen lost/found reporting with dual-encoder multimodal AI, zero-knowledge ownership verification, and an explainable 5-factor scoring engine.

## 🌐 Live Website

* **Live Demo:** https://find-it-neon-ten.vercel.app

---

## 🏗️ System Architecture & End-to-End Pipeline

```
  ┌───────────────────────┐
  │ Next.js 16 Frontend   │ (TypeScript, Tailwind, Linear/Vercel Dark UI, Leaflet Maps)
  └──────────┬────────────┘
             │ multipart/form-data (Images, GPS/Zone, Metadata)
             ▼
  ┌───────────────────────┐
  │ Express 4 Backend API │ (Node.js, JWT Auth, Google GIS OAuth, Multer, Nodemailer)
  └─────┬───────────┬─────┘
        │           │
        │           │ HTTP JSON Proxy (Match & Embedding Requests)
        │           ▼
        │    ┌───────────────────────────────┐
        │    │ FastAPI AI Microservice (:8001)│
        │    │ • OpenCLIP (ViT-B/32)         │ -> 512-dim visual embeddings
        │    │ • S-BERT (all-MiniLM-L6-v2)   │ -> 384-dim semantic text embeddings
        │    │ • 5-Factor Explainable Matcher│
        │    └──────────────┬────────────────┘
        │                   │
        ▼                   ▼
  ┌───────────────────────────────────────────┐
  │ MongoDB Database                          │
  │ • Real-time Item Reports                  │
  │ • Persistent Image & Text Vector Caches   │
  │ • Claims & Ground-Truth Feedback Logs     │
  └───────────────────────────────────────────┘
```

---

## 🎯 Verification of Core Criteria

### 1. End-to-End MVP Pipeline
* **Frontend Upload:** [`frontend/src/components/ItemUploadForm.tsx`](frontend/src/components/ItemUploadForm.tsx) captures multi-image uploads, item metadata, Sylhet geographical zones, and secret anti-fraud verification hints.
* **Backend Processing:** [`backend/src/routes/itemRoutes.js`](backend/src/routes/itemRoutes.js) processes file uploads with Cloudinary remote storage (and disk fallback), validates data with Mongoose, and persists to MongoDB.
* **AI Service Dispatch:** Express communicates via asynchronous HTTP with [`ai-service/main.py`](ai-service/main.py) to extract OpenCLIP visual embeddings and Sentence Transformer contextual vectors.
* **MongoDB Storage:** [`backend/src/models/ItemReport.js`](backend/src/models/ItemReport.js) stores items and precomputed dense vectors.

### 2. Validation Dataset & Research Integration
* **Research Directory:** [`research/`](research/) holds a 500-item benchmark (250 Lost + 250 Found photos curated from the public [Google Open Images V7](https://storage.googleapis.com/openimages/web/index.html) set, CC BY licensed), split 350 / 74 / 76, plus metadata, ground truth and results.
* **How the pairs are built (be aware):** public Lost-and-Found paired datasets do not exist, so each Found photo is an augmented copy (crop / brightness change) of its Lost photo. Description and colour are copied too, and location / date are `unknown`. Treat the numbers below as a pipeline sanity check, not as real-world accuracy.
* **Real-photo check:** [`dataset/real_validation_100/`](dataset/real_validation_100/) has 10 Lost / 10 Found pairs where the two photos of the same object are genuinely different shots.
* **Evaluation uses the real models** (OpenCLIP + Sentence-BERT run on every image / text, nothing simulated): `python ai-service/evaluate_real.py` and `python ai-service/tests/validate_real_dataset.py`.

**Protocol:** each Lost item is a query ranked against the Found items of the same split (open set; one relevant item per query, ties ranked pessimistically). The old 5-candidate lists in `ground_truth.csv` are not used for scoring because `R@5 = 1.0` and `P@5 = 0.2` hold for them by construction. "Hard" re-perturbs each Found photo (strong crop, rotation, colour jitter, blur).

| Configuration (250 queries vs 250 Found, hard photos) | R@1 | R@5 | MRR |
|---|---|---|---|
| Attributes only | 0.040 | 0.212 | 0.168 |
| Text only (S-BERT) | 0.100 | 0.564 | 0.285 |
| Image only (OpenCLIP) | 0.940 | 0.988 | 0.959 |
| **Multimodal (image + text + attributes)** | **0.976** | **1.000** | **0.986** |

On the as-provided photos, image-only and multimodal both reach MRR 1.00 (the Found photo is a near-copy of the Lost one). On the 10 genuinely different real photo pairs, the correct match ranks first for 10 / 10 items (MRR 1.00), with an average match score of 86.5% against 51.5% for wrong pairs.

* **Weights:** a grid search on the validation split (visual / text / attribute only, because location and time are unknown in this data) gave 0.3 / 0.4 / 0.3, which scores the same as the default weights on every metric. The data cannot show that tuning helps, so the defaults in [`ai-service/src/config.py`](ai-service/src/config.py) are unchanged. Location and time weights are not validated by this dataset.
* **Takeaway:** fusing modalities beats any single modality (image alone misses 6% of top-1 under heavy perturbation; text and attributes alone are weak because many items share a category / colour).
* Results: [`research/results/real_evaluation.json`](research/results/real_evaluation.json), `real_evaluation.csv`, `graphs/ablation_mrr.png`. The older `final_metrics.csv` / `optimized_weights.json` come from the 5-candidate protocol and are superseded.
* **Live Interactive Tuning Console:** [`frontend/src/components/WeightsModal.tsx`](frontend/src/components/WeightsModal.tsx) lets admins tune weights (`POST /api/items/weights/tune`).
* **Continuous Feedback Loop:** admin approve / reject decisions in [`backend/src/routes/claimRoutes.js`](backend/src/routes/claimRoutes.js) are recorded as match feedback.

### 3. Evaluation Harness
* [`ai-service/evaluate_real.py`](ai-service/evaluate_real.py): runs OpenCLIP + S-BERT, reports P@k, R@k (k = 1, 3, 5, 10) and MRR, with an ablation (image / text / attributes / combined) and validation-split weight tuning.
* [`ai-service/tests/validate_real_dataset.py`](ai-service/tests/validate_real_dataset.py): ranking and threshold metrics on the real photo pairs.
* [`ai-service/tests/evaluate_ir_metrics.py`](ai-service/tests/evaluate_ir_metrics.py) runs on `dataset/campus_benchmark_350.json`, which is synthetic (generated vectors). Use it for pipeline tests only, never as accuracy evidence.

### 4. Admin Verification & Explainability
* **Explainable 5-Factor Formulation:**
  $$\text{Score} = W_{\text{img}}(S_{\text{img}}) + W_{\text{txt}}(S_{\text{txt}}) + W_{\text{loc}}(S_{\text{loc}}) + W_{\text{time}}(S_{\text{time}}) + W_{\text{attr}}(S_{\text{attr}})$$
* **Breakdown & Cues:** Every match provides explicit visual cues, S-BERT semantic similarities, landmark overlaps, and shared keyword tokens.
* **Zero-Knowledge Ownership Challenges:** Groq LLM (Llama 3.1) dynamically generates secret anti-fraud questions (`POST /api/items/generate-challenge`).
* **Human-in-the-Loop Safeguard:** AI output is strictly advisory; physical item release is gated behind verified administrative review in [`frontend/src/components/ClaimModal.tsx`](frontend/src/components/ClaimModal.tsx).

### 5. Multi-Layer Cache, Batch & Resilient Fallbacks
* **Multi-Layer Caching:**
  1. *In-Memory LRU Vector Cache:* SHA-256 content-hashed LRU caches (`_IMAGE_CACHE`, `_TEXT_CACHE`) in [`ai-service/src/embeddings.py`](ai-service/src/embeddings.py).
  2. *Short-Term Query Cache:* 30-second TTL in-memory match cache in Express to prevent redundant AI re-queries.
  3. *MongoDB Vector Persistence:* Extracted vectors are cached inside the item document (`imageEmbedding`, `textEmbedding`).
* **Batch Operations:** [`POST /api/batch-embed`](ai-service/main.py) allows bulk generation of dense embeddings for multiple items in a single request.
* **Resilient Multi-Tier Fallbacks:**
  * *No Image Fallback:* Zero-shot text-only semantic matching dynamically re-normalizes weights.
  * *Cloudinary Fallback:* Seamless automatic downgrade to local disk storage if Cloudinary credentials fail.
  * *Groq LLM Fallback:* High-precision heuristic security rule generator activates if Groq API is offline.
  * *Service Degradation Fallback:* Express backend gracefully handles offline FastAPI states with HTTP 503 advisories.

---

## 🚀 Getting Started

### 1. Prerequisites
* **Node.js** (v18+)
* **Python** (v3.10+ with PyTorch, OpenCLIP, Sentence-Transformers)
* **MongoDB** (running locally on port 27017 or remote Atlas URI)

### 2. Environment Setup
```bash
# Backend (.env)
PORT=5000
MONGODB_URI=mongodb://localhost:27017/findit
JWT_SECRET=your_jwt_secret_key
AI_SERVICE_URL=http://localhost:8001
GROQ_API_KEY=your_optional_groq_api_key

# Frontend (.env.local)
NEXT_PUBLIC_API_URL=http://localhost:5000

# AI Service (.env)
PORT=8001
MONGODB_URI=mongodb://localhost:27017/findit
```

### 3. Launching All Services (One-Click)
On Windows:
```cmd
start-all.bat
```
Or start each service independently:
```bash
# Terminal 1 - Backend API (:5000)
cd backend && npm run dev

# Terminal 2 - AI Microservice (:8001)
cd ai-service && .venv\Scripts\python main.py

# Terminal 3 - Frontend UI (:3000)
cd frontend && npm run dev
```

---

## 📜 License
MIT License. Built for university academic evaluation and public sector campus safety initiatives.
