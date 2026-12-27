"""
Phase 2: IDRiD Dataset verification, stratified 80/20 split audit,
and sample discovery utility.
"""

import json
from pathlib import Path
from typing import Dict, List

import pandas as pd
from sklearn.model_selection import train_test_split

from config import CLASS_NAMES, IDRID_DIR


def audit_idrid_dataset() -> Dict:
    """
    Verify the local IDRiD dataset (413 train + 103 test images),
    reproduce the stratified 80/20 split (seed=42), and return summary statistics.
    """
    train_dir = IDRID_DIR / "a. Training Set"
    test_dir = IDRID_DIR / "b. Testing Set"
    train_csv = IDRID_DIR / "a. IDRiD_Disease Grading_Training Labels.csv"
    test_csv = IDRID_DIR / "b. IDRiD_Disease Grading_Testing Labels.csv"

    if not IDRID_DIR.exists() or not train_csv.exists() or not test_csv.exists():
        return {
            "available": False,
            "message": f"IDRiD dataset not found at {IDRID_DIR}",
        }

    train_df = pd.read_csv(train_csv, usecols=["Image name", "Retinopathy grade"]).dropna()
    test_df = pd.read_csv(test_csv, usecols=["Image name", "Retinopathy grade"]).dropna()

    train_df["Image name"] = train_df["Image name"].astype(str).str.strip()
    train_df["Retinopathy grade"] = train_df["Retinopathy grade"].astype(int)
    test_df["Image name"] = test_df["Image name"].astype(str).str.strip()
    test_df["Retinopathy grade"] = test_df["Retinopathy grade"].astype(int)

    train_df["image_path"] = train_df["Image name"].apply(lambda n: str(train_dir / f"{n}.jpg"))
    test_df["image_path"] = test_df["Image name"].apply(lambda n: str(test_dir / f"{n}.jpg"))

    train_missing = int((~train_df["image_path"].apply(lambda p: Path(p).is_file())).sum())
    test_missing = int((~test_df["image_path"].apply(lambda p: Path(p).is_file())).sum())

    train_split, val_split = train_test_split(
        train_df,
        test_size=0.20,
        random_state=42,
        stratify=train_df["Retinopathy grade"],
    )

    def _counts(df: pd.DataFrame) -> Dict[str, int]:
        vc = df["Retinopathy grade"].value_counts().to_dict()
        return {CLASS_NAMES[g]: int(vc.get(g, 0)) for g in range(5)}

    return {
        "available": True,
        "total_images": int(len(train_df) + len(test_df)),
        "train_split_count": int(len(train_split)),
        "val_split_count": int(len(val_split)),
        "test_count": int(len(test_df)),
        "missing_files": train_missing + test_missing,
        "distributions": {
            "train": _counts(train_split),
            "validation": _counts(val_split),
            "test": _counts(test_df),
        },
    }


def get_sample_test_images(limit_per_grade: int = 2) -> List[Dict]:
    """Return a curated list of held-out IDRiD test images for quick testing in the UI."""
    test_dir = IDRID_DIR / "b. Testing Set"
    test_csv = IDRID_DIR / "b. IDRiD_Disease Grading_Testing Labels.csv"
    if not test_csv.exists():
        return []

    test_df = pd.read_csv(test_csv, usecols=["Image name", "Retinopathy grade"]).dropna()
    test_df["Image name"] = test_df["Image name"].astype(str).str.strip()
    test_df["Retinopathy grade"] = test_df["Retinopathy grade"].astype(int)

    samples = []
    for grade in range(5):
        subset = test_df[test_df["Retinopathy grade"] == grade].head(limit_per_grade)
        for _, row in subset.iterrows():
            img_path = test_dir / f"{row['Image name']}.jpg"
            if img_path.is_file():
                samples.append(
                    {
                        "id": row["Image name"],
                        "filename": img_path.name,
                        "true_grade": int(grade),
                        "true_label": CLASS_NAMES[grade],
                    }
                )
    return samples


if __name__ == "__main__":
    print(json.dumps(audit_idrid_dataset(), indent=2))
