import requests
import os

# Thư mục lưu các file PDF
output_dir = "thanhca_pdf"
if not os.path.exists(output_dir):
    os.makedirs(output_dir)
    print(f"Đã tạo thư mục: {output_dir}")

# Vòng lặp từ 1 đến 387
for i in range(1, 388): # range(1, 388) sẽ chạy từ 1 đến 387
    url = f"https://wiki.thuvientinlanh.org/ThanhCa/TVCHH/sheet/{i}.pdf"
    file_path = os.path.join(output_dir, f"{i}.pdf")

    try:
        print(f"Đang tải {url}...")
        response = requests.get(url, timeout=10) # Thêm timeout để tránh script bị treo

        # Kiểm tra mã trạng thái HTTP (200 là thành công)
        if response.status_code == 200:
            with open(file_path, "wb") as f:
                f.write(response.content)
            print(f"Đã tải thành công: {file_path}")
        else:
            print(f"Lỗi khi tải {url}. Mã lỗi: {response.status_code}")

    except requests.exceptions.RequestException as e:
        print(f"Lỗi kết nối khi tải {url}: {e}")

print("Hoàn tất quá trình tải.")
