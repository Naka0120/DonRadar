import sys
import os
import json
from flask import Flask, jsonify, render_template

# Ensure we can import Rader_Maker modules
base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
rader_maker_dir = os.path.join(base_dir, 'Rader_Maker')
sys.path.append(base_dir)
sys.path.append(rader_maker_dir)

from Rader_Maker.main import process_all_files

app = Flask(__name__)

# Global storage for calculated data
cached_data = {
    "songs": []
}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/songs')
def get_songs():
    return jsonify(cached_data)

def startup_calculation():
    print("Starting startup process...")
    csv_path = os.path.join(base_dir, 'csv', 'RADER.csv')
    
    if os.path.exists(csv_path):
        print(f"Found CSV at {csv_path}. Loading data from CSV...")
        try:
            import csv
            songs = []
            with open(csv_path, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                # Map CSV columns to JSON keys
                # CSV: 曲名, 複合処理, 平均密度, 瞬間密度, HS変化, BPM変化, 叩き分け, 連打秒数, 風船打数, 総ノーツ数, ドンの数, カツの数
                for row in reader:
                    songs.append({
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
                    })
            cached_data["songs"] = songs
            print(f"Loaded {len(songs)} songs from CSV.")
            return
        except Exception as e:
            print(f"Error reading CSV: {e}. Falling back to calculation.")

    # Fallback to calculation
    print("CSV not found or error reading. calculating from source files...")
    humen_dir = os.path.join(base_dir, 'Humen')
    
    if not os.path.exists(humen_dir):
        print(f"Error: Directory not found at {humen_dir}")
        return

    results = process_all_files(humen_dir)
    
    songs = []
    # Result format: (name, chord, notes, peak, hyspeed, bpm, technics, renda, balloon, total, don, katsu)
    # Check main.py for exact indices
    # main.py: results.append((display_name, chord, notes, peak, hyspeed, bpm, technics, renda, balloon, don+katsu, don, katsu))
    
    import math
    for r in results:
        # Sanitize function
        def sanitize(val):
            try:
                f = float(val)
                if math.isnan(f) or math.isinf(f):
                    return 0
                return f
            except (ValueError, TypeError):
                return val

        songs.append({
            "title": str(r[0]),
            "chord": sanitize(r[1]),
            "notes": sanitize(r[2]),
            "peak": sanitize(r[3]),
            "hs": sanitize(r[4]),
            "bpm": sanitize(r[5]),
            "technics": sanitize(r[6]),
            "renda": sanitize(r[7]),
            "balloon": int(r[8]) if r[8] is not None else 0,
            "total_notes": int(r[9]) if r[9] is not None else 0,
            "don": int(r[10]) if r[10] is not None else 0,
            "katsu": int(r[11]) if r[11] is not None else 0
        })
    
    cached_data["songs"] = songs
    print(f"Calculation complete. Loaded {len(songs)} songs. (Sanitized)")
    
    # Save to CSV for next time
    try:
        os.makedirs(os.path.dirname(csv_path), exist_ok=True)
        import csv
        with open(csv_path, 'w', newline='', encoding='utf-8') as csvfile:
            writer = csv.writer(csvfile)
            writer.writerow(['曲名', '複合処理', '平均密度', '瞬間密度', 'HS変化', 'BPM変化', '叩き分け', '連打秒数', '風船打数', '総ノーツ数', 'ドンの数', 'カツの数'])
            for r in results:
                 # Ensure sanitation for values written to CSV too?
                 # Or just raw. Let's use the sanitized 'songs' dict to be safe/consistent?
                 # But 'results' order matches.
                 # Let's map 'songs' back to list or just write 'results' and hope it's clean enough.
                 # Actually, better to use the sanitized values from 'songs' list to write to CSV to avoid NaNs.
                 pass
            
            # Writing using 'songs' data
            for song in songs:
                 writer.writerow([
                     song['title'],
                     song['chord'],
                     song['notes'],
                     song['peak'],
                     song['hs'],
                     song['bpm'],
                     song['technics'],
                     song['renda'],
                     song['balloon'],
                     song['total_notes'],
                     song['don'],
                     song['katsu']
                 ])
            print(f"Saved calculated data to {csv_path}")
    except Exception as e:
        print(f"Failed to save CSV: {e}")

if __name__ == '__main__':
    startup_calculation()
    print("Starting Web Server at http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)
