# Real Dataset Folder

This folder stores real fake-news datasets used for training.

Current local datasets:

- `news_dataset.csv` - Indonesian Mafindo 2024 dataset
- `global_train.tsv` - English global fake-news train split
- `global_validation.tsv` - English global fake-news validation split
- `global_test.tsv` - English global fake-news test split

When you run training, all `.csv` and `.tsv` files in this folder are loaded and merged.

Supported formats:

1. Single CSV:
   - `data/news_dataset.csv`
   - Columns can be `title`, `text`, and `label`
   - Labels can be `fake`, `false`, `0`, `hoax`, `real`, `true`, `1`, or `valid`

2. TSV/CSV with binary label:
   - Columns can be `title`, `text`, and `label`
   - `label = 0` becomes `HOAX`
   - `label = 1` becomes `VALID`

3. Kaggle ISOT style:
   - `data/Fake.csv`
   - `data/True.csv`
   - Fake rows will become `HOAX`
   - True rows will become `VALID`

You can also train from any CSV path:

```powershell
$env:DATASET_PATH="C:\path\to\dataset.csv"
.\.venv\Scripts\python.exe -m model.train
```

After training, restart the backend:

```powershell
.\.venv\Scripts\python.exe backend\app.py
```
