import os
import zipfile
import requests
from io import BytesIO

SVG_ZIP_URL = "https://github.com/htdebeer/SVG-cards/archive/refs/heads/master.zip"
DEST_FOLDER = "acebot-extension/cards"

# Map SVG filenames to standard card ranks
rank_map = {
    "1": "A", "2": "2", "3": "3", "4": "4", "5": "5", "6": "6",
    "7": "7", "8": "8", "9": "9", "10": "T",
    "jack": "J", "queen": "Q", "king": "K", "ace": "A"
}

suit_map = {
    "club": "c",
    "diamond": "d",
    "heart": "h",
    "spade": "s"
}

def ensure(dest):
    if not os.path.exists(dest):
        os.makedirs(dest)

def download_and_extract():
    print("Starting download of SVG-cards deck...")
    r = requests.get(SVG_ZIP_URL)
    if r.status_code != 200:
        print("Download failed with status code:", r.status_code)
        return
    print("Download successful, extracting cards...")
    z = zipfile.ZipFile(BytesIO(r.content))
    saved = set()  # track already saved cards
    for info in z.infolist():
        if info.filename.endswith(".png") and "1x" in info.filename:  # only 1x resolution
            filename = os.path.basename(info.filename)
            if "_" not in filename:
                continue
            suit_rank = filename.replace(".png", "")
            parts = suit_rank.split("_")
            if len(parts) != 2:
                continue
            suit, rank_str = parts
            rank_str = rank_str.lower()
            suit = suit.lower()
            rank = rank_map.get(rank_str)
            suit_short = suit_map.get(suit)
            if rank and suit_short:
                new_name = f"{rank}{suit_short}.png"
                if new_name in saved:
                    continue
                saved.add(new_name)
            else:
                continue
            src = z.read(info.filename)
            ensure(DEST_FOLDER)
            with open(os.path.join(DEST_FOLDER, new_name), "wb") as f:
                f.write(src)
            print(f"Saved {new_name}")
    print(f"Done — {len(saved)} cards extracted and saved in {DEST_FOLDER}")

if __name__ == "__main__":
    download_and_extract()
