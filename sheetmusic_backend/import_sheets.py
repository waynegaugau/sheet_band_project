# import_sheets.py
import os
import django
import requests
import xml.etree.ElementTree as ET

# Thiết lập môi trường Django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "sheetmusic_backend.settings")
django.setup()

from sheets.models import Sheet, Collection, CollectionItem

# URL cơ sở để tải file MusicXML
BASE_URL = "https://thanhca.httlvn.org/Download/SheetMusic/"

# Thư mục để lưu file MusicXML
STATIC_DIR = os.path.join(os.path.dirname(__file__), 'sheetmusic_backend', 'static')
DOWNLOAD_DIR = os.path.join(STATIC_DIR, 'musicxml')
os.makedirs(DOWNLOAD_DIR, exist_ok=True)


def parse_musicxml(xml_content):
    """Phân tích nội dung MusicXML và trích xuất thông tin."""
    root = ET.fromstring(xml_content)

    # Tìm kiếm tiêu đề trong thẻ <movement-title> (chuẩn)
    title = root.find("movement-title")
    if title is None:
        # Nếu không có, tìm trong thẻ <credit>
        credit_words_tags = root.findall(".//credit-words")
        for tag in credit_words_tags:
            if tag.text and tag.get('font-weight') == 'bold' and tag.get('font-size') == '22':
                title = tag.text
                break
    else:
        title = title.text

    title = title if title is not None else "Unknown Title"

    # Tìm kiếm tác giả và người soạn nhạc trong thẻ <creator> (chuẩn)
    composer = root.find(".//creator[@type='composer']")
    composer = composer.text if composer is not None else "Unknown Composer"

    lyricist = root.find(".//creator[@type='lyricist']")
    lyricist = lyricist.text if lyricist is not None else "Unknown Lyricist"

    return {
        "title": title,
        "artist": lyricist,
        "composer": composer,
        "lyricist": lyricist
    }


def import_sheet_music():
    """Tự động thêm sheet nhạc vào database."""
    print("Bắt đầu quá trình import sheet nhạc...")

    # TẠO MỘT ĐỐI TƯỢNG COLLECTION "THÁNH CA"
    thanh_ca_collection, created = Collection.objects.get_or_create(name="Thánh ca")
    if created:
        print(f"Đã tạo bộ sưu tập: {thanh_ca_collection.name}")

    for i in range(1, 904):
        url = f"{BASE_URL}{i}"

        try:
            response = requests.get(url, timeout=10)
            if response.status_code == 200:
                xml_content = response.content
                info = parse_musicxml(xml_content)
                db_url = f"/static/musicxml/sheet_{i}.musicxml"

                sheet, created = Sheet.objects.get_or_create(
                    music_xml_url=db_url,
                    defaults={
                        "title": info["title"],
                        "artist": info["artist"],
                        "composer": info["composer"],
                        "lyricist": info["lyricist"]
                    }
                )
                if created:
                    print(f"Đã thêm mới bài hát: {info['title']} (ID: {sheet.id})")
                else:
                    print(f"Bài hát đã tồn tại: {info['title']}")

                # TẠO MỘT ĐỐI TƯỢNG COLLECTIONITEM ĐỂ LIÊN KẾT
                CollectionItem.objects.get_or_create(
                    collection=thanh_ca_collection,
                    sheet=sheet,
                    defaults={'number': i}
                )

            else:
                print(f"Không thể tải xuống bài hát {i}. Mã lỗi: {response.status_code}")

        except requests.exceptions.RequestException as e:
            print(f"Lỗi khi kết nối tới {url}: {e}")

    print("Hoàn thành quá trình import.")


if __name__ == "__main__":
    import_sheet_music()