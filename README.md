# AI Fake News Detector Chrome Extension

A complete Chrome Extension and Python backend system for real-time fake news detection.

## Project structure

- `/extension`
  - `manifest.json` - Chrome Manifest V3 configuration
  - `content.js` - Extracts visible article text and injects badge
  - `background.js` - Sends text to backend API and stores results
  - `popup.html` - Extension popup UI
  - `popup.js` - Loads result state and refreshes page prediction
  - `style.css` - Popup styling

- `/backend`
  - `app.py` - Flask API server for predictions
  - `requirements.txt` - Python dependencies

- `/model`
  - `model_utils.py` - Text cleaning and preprocessing
  - `predictor.py` - Model loader and prediction interface
  - `train.py` - Train TF-IDF + Logistic Regression and save artifacts
  - `/artifacts` - Serialized model and vectorizer output files

- `/scripts`
  - `train_model.ps1` - Train model helper script
  - `run_backend.ps1` - Start backend helper script

## Setup instructions

### 1. Prepare Python environment

1. Open PowerShell in the project root:
   ```powershell
   cd "C:\Users\GAL'EN\ai-fake-news-detector"
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r backend\requirements.txt
   ```

2. Train the model once:
   ```powershell
   python model\train.py
   ```

### 2. Run the backend API

```powershell
python backend\app.py
```

The backend will be available at `http://localhost:8000`.

### 3. Load the extension in Chrome

1. Open Chrome and go to `chrome://extensions/`.
2. Enable `Developer mode`.
3. Click `Load unpacked`.
4. Select the `extension` folder inside this project.
5. Confirm the extension is loaded.

### 4. Test the result

- Open any news article page.
- The floating badge appears in the top-right.
- Open the extension popup to see the label and confidence.
- Use the refresh button when the page text changes.

## Customization and deployment

- To connect to a deployed backend, update `extension/background.js`'s `BACKEND_URL` value.
- Add the deployed backend URL to `extension/manifest.json` under `host_permissions`.
- If your deployed API has a custom origin, set `ALLOWED_ORIGINS` in the backend environment.

## Scaling suggestions

- Replace TF-IDF + Logistic Regression with a transformer model inside `/model/predictor.py`.
- Add a training pipeline with a larger labeled dataset and cross-validation.
- Store predictions by URL in `chrome.storage.local` for faster repeated checks.
- Add a server-side caching layer for frequent requests.
- Introduce authenticated API access and rate limiting for production.
