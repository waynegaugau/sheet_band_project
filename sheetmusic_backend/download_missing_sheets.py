import os
import django
import requests
import xml.etree.ElementTree as ET
import time

# Thiết lập môi trường Django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "sheetmusic_backend.settings")
django.setup()

from sheets.models import Sheet

# URL cơ sở để tải file MusicXML
BASE_URL = "https://thanhca.httlvn.org/Download/SheetMusic/"

# Thư mục để lưu file MusicXML
STATIC_DIR = os.path.join(os.path.dirname(__file__), 'sheetmusic_backend', 'static')
DOWNLOAD_DIR = os.path.join(STATIC_DIR, 'musicxml')

def download_missing_sheets():
    """
    Tải xuống các file MusicXML còn thiếu cho các bài hát đã có trong database.
    """
    print("Bắt đầu quá trình tải xuống các file MusicXML còn thiếu...")

    # Lấy tất cả các bài hát từ database
    all_sheets = Sheet.objects.all()

    os.makedirs(DOWNLOAD_DIR, exist_ok=True)

    for sheet in all_sheets:
        # Trích xuất ID từ URL
        try:
            sheet_id = int(sheet.music_xml_url.split('/static/musicxml/sheet_')[1].replace('.musicxml', ''))
        except (IndexError, ValueError):
            print(f"Bỏ qua sheet có ID {sheet.id} vì URL không hợp lệ: {sheet.music_xml_url}")
            continue

        file_path = os.path.join(DOWNLOAD_DIR, f"sheet_{sheet_id}.musicxml")

        # Kiểm tra xem file đã tồn tại chưa
        if not os.path.exists(file_path):
            print(f"File cho bài hát '{sheet.title}' (ID: {sheet.id}) không tồn tại. Đang tải xuống...")

            # Tải file từ URL gốc
            source_url = f"{BASE_URL}{sheet_id}"

            try:
                response = requests.get(source_url, timeout=15)
                if response.status_code == 200:
                    with open(file_path, "wb") as f:
                        f.write(response.content)
                    print(f"Đã tải và lưu thành công file cho bài hát '{sheet.title}'.")
                else:
                    print(f"Lỗi khi tải xuống file cho bài hát '{sheet.title}'. Mã lỗi: {response.status_code}")
            except requests.exceptions.RequestException as e:
                print(f"Lỗi kết nối khi tải file cho bài hát '{sheet.title}': {e}")
        else:
            print(f"File cho bài hát '{sheet.title}' đã tồn tại. Bỏ qua.")

        time.sleep(1) # Chờ 1 giây để tránh bị block

    print("\nHoàn thành quá trình tải xuống.")

if __name__ == "__main__":
    download_missing_sheets()