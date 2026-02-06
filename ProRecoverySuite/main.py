import eel
import os
import threading
import time
import tkinter as tk
from tkinter import filedialog
import string

# --- MASTER SIGNATURE DATABASE ---
SIGNATURES = {
    'Images': {
        'JPG': (b'\xff\xd8\xff', b'\xff\xd9'),
        'PNG': (b'\x89PNG\r\n\x1a\n', b'\x49\x45\x4e\x44\xae\x42\x60\x82'),
        'BMP': (b'BM', None),
        'GIF': (b'GIF8', b';')
    },
    'Documents': {
        'PDF': (b'%PDF', b'%%EOF'),
        'DOCX_ZIP': (b'PK\x03\x04', None) # Covers DOCX, XLSX, PPTX, APK, JAR
    },
    'Media': {
        'MP3': (b'ID3', None),
        'MP4': (b'\x00\x00\x00\x18ftyp', None),
        'MKV': (b'\x1A\x45\xDF\xA3', None),
        'WAV': (b'RIFF', None)
    },
    'System': {
        'EXE': (b'MZ', None),
        'SQLITE': (b'SQLite format 3\x00', None)
    }
}

CHUNK_SIZE = 1024 * 4 # Increased to 4KB for faster scanning
eel.init('frontend/dist') 

# --- HELPER: Detect Drives Robustly ---
@eel.expose
def get_system_drives():
    drives = []
    # Windows requires trailing backslash to detect root properly (e.g. C:\)
    for letter in string.ascii_uppercase:
        root = f"{letter}:\\"
        if os.path.exists(root):
            drives.append(letter)
    return drives

@eel.expose
def browse_output_folder():
    root = tk.Tk()
    root.withdraw() 
    root.attributes('-topmost', True) 
    folder = filedialog.askdirectory()
    root.destroy()
    return folder

# --- CORE LOGIC ---
@eel.expose
def start_recovery(drive_letter, output_path, active_filters):
    t = threading.Thread(target=run_engine, args=(drive_letter, output_path, active_filters), daemon=True)
    t.start()

def run_engine(drive, out_path, filters):
    drive_path = fr"\\.\{drive}:"
    
    timestamp = time.strftime("%Y%m%d_%H%M%S")
    session_name = f"Recovered_{drive}_{timestamp}"
    final_path = os.path.join(out_path, session_name)
    
    if not os.path.exists(final_path):
        os.makedirs(final_path)

    eel.update_status(f"MOUNTING DRIVE {drive} [RAW MODE]...")
    eel.add_log(f"[*] Target Volume: {drive_path}")
    eel.add_log(f"[*] Output Directory: {final_path}")
    eel.update_progress(True) # Start Animation

    try:
        with open(drive_path, "rb") as d:
            sector = 0
            files = 0
            
            eel.add_log("[*] Engine Started. Reading Sectors...")
            
            while True:
                try:
                    data = d.read(CHUNK_SIZE)
                except:
                    break 
                if not data: break

                # Signature Matching
                for category, types in SIGNATURES.items():
                    for ext, (start, end) in types.items():
                        
                        if ext not in filters: continue

                        if data.startswith(start):
                            files += 1
                            filename = f"file_{files}.{ext.lower().replace('/','_')}"
                            save_file = os.path.join(final_path, filename)
                            
                            eel.update_status(f"RECOVERING: {filename}")
                            
                            with open(save_file, "wb") as f:
                                f.write(data)
                                curr = 0
                                MAX_MB = 50 
                                while curr < MAX_MB * 1024 * 1024:
                                    chunk = d.read(CHUNK_SIZE)
                                    if not chunk: break
                                    f.write(chunk)
                                    curr += CHUNK_SIZE
                                    if end and end in chunk: break
                
                sector += 1
                if sector % 2000 == 0:
                    eel.add_log(f"[*] Scanned {sector * 4} KB...")
                    eel.sleep(0.0001) # Tiny sleep to keep UI responsive

            eel.update_status("SCAN COMPLETED SUCCESSFULLY")
            eel.add_log(f"[*] Total Recovered: {files} Files")

    except PermissionError:
        eel.update_status("ERROR: ACCESS DENIED")
        eel.add_log("[CRITICAL] Run Software as Administrator!")
    except Exception as e:
        eel.add_log(f"[Err] {str(e)}")
    
    eel.update_progress(False) # Stop Animation

# --- APP START (Fixed for Production) ---
if __name__ == '__main__':
    print("Starting Recovery Suite Pro...")
    
    # Pointing to the BUILD folder directly
    # This guarantees eel.js will load correctly
    try:
        eel.start('index.html', size=(1000, 700), position=(100, 100))
    except EnvironmentError:
        # If Chrome isn't installed, fall back to Edge/Default browser
        eel.start('index.html', size=(1000, 700), mode='edge')