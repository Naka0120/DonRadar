import csv
import json
import os

def convert_csv_to_json():
    csv_path = '../csv/RADER.csv'
    json_path = 'static/data.json'
    
    songs = []
    
    if not os.path.exists(csv_path):
        print(f"Error: {csv_path} not found.")
        return

    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            try:
                # Type conversion matches app.py logic
                song = {
                    "title": row.get('曲名', ''),
                    "chord": float(row.get('複合処理', 0)),
                    "notes": float(row.get('平均密度', 0)),
                    "peak": float(row.get('瞬間密度', 0)),
                    "hs": float(row.get('HS変化', 0)),
                    "bpm": float(row.get('BPM変化', 0)),
                    "technics": float(row.get('叩き分け', 0)),
                    "renda": float(row.get('連打秒数', 0)),
                    "balloon": int(row.get('風船打数', 0)),
                    "total_notes": int(row.get('総ノーツ数', 0)),
                    "don": int(row.get('ドンの数', 0)),
                    "katsu": int(row.get('カツの数', 0))
                }
                songs.append(song)
            except ValueError as e:
                print(f"Skipping row due to error: {e}")
                continue

    output_data = {"songs": songs}
    
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(output_data, f, ensure_ascii=False, indent=None) # Minified for smaller size
        
    print(f"Successfully converted {len(songs)} songs to {json_path}")

if __name__ == "__main__":
    convert_csv_to_json()
